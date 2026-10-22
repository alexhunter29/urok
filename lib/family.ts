import {env} from 'cloudflare:workers';
import {database} from '@/lib/server';
import {Data,bookSlot,dayKey,endTime,extendWeeklySchedule,moscowNow,studentView} from '@/lib/model';

export const FAMILY_COOKIE='urok_family_session';
export const INVITE_TTL=7*24*60*60*1000;
export const CODE_TTL=10*60*1000;
export const SESSION_TTL=30*24*60*60*1000;
const CODE_WINDOW=15*60*1000;

export type GuardianAccount={id:string;email:string;owner:string;created:number};
export type GuardianSession=GuardianAccount&{sessionHash:string;sessionExpires:number};
export type GuardianInvite={id:string;token_hash:string;owner:string;student_id:string;status:string;expires:number;created:number;accepted_by:string|null};
export type FamilyView={
 email:string;
 teacher:{name:string;practice:string};
 children:Array<{id:string;view:ReturnType<typeof studentView>}>;
 upcoming:Array<{studentId:string;studentName:string;color:number;date:string;start:string;minutes:number;subject:string}>;
 finance:{totalDue:number;totalCredit:number;children:Array<{studentId:string;name:string;due:number;credit:number}>};
};

export class FamilyError extends Error{constructor(message:string,public status=400){super(message)}}
const runtime=(key:string)=>(env as unknown as Record<string,string|undefined>)[key];
export const sameOrigin=(req:Request)=>req.headers.get('origin')===new URL(req.url).origin;
export const familyJson=(value:unknown,status=200)=>Response.json(value,{status,headers:{'Cache-Control':'no-store','Referrer-Policy':'no-referrer'}});
export function normalizeEmail(value:unknown){
 if(typeof value!=='string')return null;
 const email=value.trim().toLocaleLowerCase('en-US');
 return email.length<=254&&/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)?email:null;
}
export async function hashSecret(value:string){
 const digest=await crypto.subtle.digest('SHA-256',new TextEncoder().encode(value));
 return Array.from(new Uint8Array(digest),byte=>byte.toString(16).padStart(2,'0')).join('');
}
export function randomToken(bytes=32){const value=crypto.getRandomValues(new Uint8Array(bytes));return Array.from(value,byte=>byte.toString(16).padStart(2,'0')).join('')}
export function randomCode(){const value=crypto.getRandomValues(new Uint32Array(1))[0]%1000000;return String(value).padStart(6,'0')}
function cookieValue(req:Request,name:string){
 const prefix=name+'=';
 return (req.headers.get('cookie')||'').split(';').map(part=>part.trim()).find(part=>part.startsWith(prefix))?.slice(prefix.length)||'';
}
function localTestEnabled(req:Request){const host=new URL(req.url).hostname;return runtime('FAMILY_AUTH_TEST_MODE')==='1'&&(host==='localhost'||host==='127.0.0.1'||host==='[::1]')}
export async function deliverLoginCode(req:Request,_email:string,code:string){
 if(localTestEnabled(req))return {devCode:code};
 throw new FamilyError('Вход по email пока доступен только в локальном тестовом режиме.',503);
}
export function sessionCookie(req:Request,token:string){
 const secure=new URL(req.url).protocol==='https:'?'; Secure':'';
 return `${FAMILY_COOKIE}=${token}; Path=/; HttpOnly; SameSite=Lax; Max-Age=${Math.floor(SESSION_TTL/1000)}${secure}`;
}
export function clearSessionCookie(req:Request){const secure=new URL(req.url).protocol==='https:'?'; Secure':'';return `${FAMILY_COOKIE}=; Path=/; HttpOnly; SameSite=Lax; Max-Age=0${secure}`}
export async function currentGuardian(req:Request):Promise<GuardianSession|null>{
 const raw=cookieValue(req,FAMILY_COOKIE);if(!raw)return null;
 const tokenHash=await hashSecret(raw),now=Date.now();
 const row=await database().prepare('SELECT a.id,a.email,a.owner,a.created,s.token_hash AS sessionHash,s.expires AS sessionExpires FROM guardian_sessions s JOIN guardian_accounts a ON a.id=s.guardian_id WHERE s.token_hash=? AND s.expires>?').bind(tokenHash,now).first<GuardianSession>();
 return row||null;
}
export async function createGuardianSession(guardianId:string){
 const raw=randomToken(),tokenHash=await hashSecret(raw),now=Date.now();
 await database().prepare('INSERT INTO guardian_sessions(token_hash,guardian_id,expires,created) VALUES(?,?,?,?)').bind(tokenHash,guardianId,now+SESSION_TTL,now).run();
 return raw;
}
export async function inviteByToken(token:unknown){
 if(typeof token!=='string'||token.length!==64||!/^[a-f0-9]+$/.test(token))return null;
 return database().prepare('SELECT * FROM guardian_invites WHERE token_hash=?').bind(await hashSecret(token)).first<GuardianInvite>();
}
export async function invitePreview(token:unknown){
 const invite=await inviteByToken(token);if(!invite)return null;
 const row=await database().prepare('SELECT data FROM workspaces WHERE owner=?').bind(invite.owner).first<{data:string}>();if(!row)return null;
 const data:Data=JSON.parse(row.data),student=data.students.find(item=>item.id===invite.student_id);if(!student)return null;
 return {studentName:student.name,teacherName:data.profile?.name||'Преподаватель',status:invite.status,expires:invite.expires};
}
export async function acceptInvite(guardian:GuardianAccount,token:unknown){
 const invite=await inviteByToken(token),now=Date.now();
 if(!invite||invite.status!=='pending'||invite.expires<=now)throw new FamilyError('Приглашение истекло, уже использовано или было отозвано.',410);
 if(invite.owner!==guardian.owner)throw new FamilyError('Этот аккаунт относится к другому преподавателю.',409);
 const workspace=await database().prepare('SELECT data FROM workspaces WHERE owner=?').bind(invite.owner).first<{data:string}>();
 const data:Data|undefined=workspace?JSON.parse(workspace.data):undefined;
 if(!data?.students.some(student=>student.id===invite.student_id))throw new FamilyError('Ученик больше не найден.',404);
 const linked=await database().prepare('SELECT guardian_id FROM guardian_students WHERE owner=? AND student_id=?').bind(invite.owner,invite.student_id).first<{guardian_id:string}>();
 if(linked&&linked.guardian_id!==guardian.id)throw new FamilyError('Ученик уже добавлен в другой родительский аккаунт. Попросите преподавателя отозвать прежний доступ.',409);
 const db=database();
 await db.batch([
  db.prepare('INSERT OR IGNORE INTO guardian_students(id,guardian_id,owner,student_id,created) VALUES(?,?,?,?,?)').bind(crypto.randomUUID(),guardian.id,invite.owner,invite.student_id,now),
  db.prepare("UPDATE guardian_invites SET status='accepted',accepted_by=? WHERE id=? AND status='pending' AND expires>?").bind(guardian.id,invite.id,now),
  db.prepare("UPDATE guardian_invites SET status='revoked' WHERE owner=? AND student_id=? AND id<>? AND status='pending'").bind(invite.owner,invite.student_id,invite.id)
 ]);
 return invite.student_id;
}
export async function familyView(guardian:GuardianAccount):Promise<FamilyView>{
 const db=database(),workspace=await db.prepare('SELECT data FROM workspaces WHERE owner=?').bind(guardian.owner).first<{data:string}>();
 if(!workspace)throw new FamilyError('Кабинет преподавателя больше недоступен.',404);
 const links=await db.prepare('SELECT student_id FROM guardian_students WHERE guardian_id=? AND owner=? ORDER BY created').bind(guardian.id,guardian.owner).all<{student_id:string}>();
 const data:Data=extendWeeklySchedule(JSON.parse(workspace.data)),ids=new Set(links.results.map(link=>link.student_id));
 const children=data.students.filter(student=>ids.has(student.id)).map(student=>({id:student.id,view:studentView(data,student.id)}));
 const now=moscowNow(),nowKey=dayKey(now)+'T'+String(now.getHours()).padStart(2,'0')+':'+String(now.getMinutes()).padStart(2,'0');
 const upcoming=children.flatMap(child=>child.view.lessons.filter(lesson=>lesson.status==='planned'&&lesson.date+'T'+endTime(lesson)>=nowKey).map(lesson=>({studentId:child.id,studentName:child.view.student.name,color:child.view.student.color,date:lesson.date,start:lesson.start,minutes:lesson.minutes,subject:child.view.student.subject}))).sort((a,b)=>(a.date+a.start).localeCompare(b.date+b.start)).slice(0,12);
 const financeChildren=children.flatMap(child=>child.view.finance?[{studentId:child.id,name:child.view.student.name,due:child.view.finance.balance.due,credit:child.view.finance.balance.credit}]:[]);
 return {email:guardian.email,teacher:{name:data.profile?.name||'Преподаватель',practice:data.profile?.practice||'Моя практика'},children,upcoming,finance:{totalDue:financeChildren.reduce((sum,item)=>sum+item.due,0),totalCredit:financeChildren.reduce((sum,item)=>sum+item.credit,0),children:financeChildren}};
}
export async function bookForGuardian(guardian:GuardianAccount,studentId:unknown,slotId:unknown){
 if(typeof studentId!=='string'||typeof slotId!=='string'||studentId.length>100||slotId.length>100)throw new FamilyError('Выберите ребёнка и свободное время.');
 const db=database(),link=await db.prepare('SELECT id FROM guardian_students WHERE guardian_id=? AND owner=? AND student_id=?').bind(guardian.id,guardian.owner,studentId).first();
 if(!link)throw new FamilyError('Доступ к этому ученику не найден.',403);
 const row=await db.prepare('SELECT data,revision FROM workspaces WHERE owner=?').bind(guardian.owner).first<{data:string;revision:number}>();if(!row)throw new FamilyError('Кабинет преподавателя недоступен.',404);
 let next:Data;try{next=bookSlot(extendWeeklySchedule(JSON.parse(row.data)),studentId,slotId)}catch(error){throw new FamilyError((error as Error).message,409)}
 const result=await db.prepare('UPDATE workspaces SET data=?,revision=revision+1 WHERE owner=? AND revision=?').bind(JSON.stringify(next),guardian.owner,row.revision).run();
 if(!result.meta.changes)throw new FamilyError('Расписание изменилось. Обновите страницу и выберите время ещё раз.',409);
 return familyView(guardian);
}
export function maskEmail(email:string){const [name,domain]=email.split('@');return `${name.slice(0,2)}${name.length>2?'***':''}@${domain}`}
export async function codeRequestAllowed(email:string){
 const since=Date.now()-CODE_WINDOW;
 const row=await database().prepare('SELECT COUNT(*) AS count FROM guardian_login_codes WHERE email=? AND created>?').bind(email,since).first<{count:number}>();
 return Number(row?.count||0)<3;
}
