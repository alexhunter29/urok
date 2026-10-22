import {database} from '@/lib/server';
import {Data} from '@/lib/model';
import {FamilyError,INVITE_TTL,familyJson,hashSecret,maskEmail,randomToken,sameOrigin} from '@/lib/family';

async function context(req:Request,studentId:unknown){
 const owner=req.headers.get('oai-authenticated-user-id');if(!owner)throw new FamilyError('Войдите в кабинет преподавателя.',401);
 if(typeof studentId!=='string'||studentId.length>100)throw new FamilyError('Ученик не выбран.');
 const row=await database().prepare('SELECT data FROM workspaces WHERE owner=?').bind(owner).first<{data:string}>();
 const data:Data|undefined=row?JSON.parse(row.data):undefined;
 if(!data?.students.some(student=>student.id===studentId))throw new FamilyError('Ученик не найден.',404);
 return {owner,studentId};
}
async function status(owner:string,studentId:string){
 const db=database(),linked=await db.prepare('SELECT a.email,g.created FROM guardian_students g JOIN guardian_accounts a ON a.id=g.guardian_id WHERE g.owner=? AND g.student_id=?').bind(owner,studentId).first<{email:string;created:number}>();
 if(linked)return {state:'connected',email:maskEmail(linked.email),connectedAt:linked.created};
 const pending=await db.prepare("SELECT expires FROM guardian_invites WHERE owner=? AND student_id=? AND status='pending' AND expires>? ORDER BY created DESC LIMIT 1").bind(owner,studentId,Date.now()).first<{expires:number}>();
 return pending?{state:'pending',expires:pending.expires}:{state:'none'};
}
export async function GET(req:Request){try{const ctx=await context(req,new URL(req.url).searchParams.get('studentId'));return familyJson(await status(ctx.owner,ctx.studentId))}catch(error){const e=error as FamilyError;return familyJson({error:e.message||'Не удалось загрузить доступ.'},e.status||503)}}
export async function POST(req:Request){
 if(!sameOrigin(req))return familyJson({error:'Запрос недоступен.'},403);
 try{
  const body=await req.json() as {studentId?:unknown},ctx=await context(req,body.studentId),db=database();
  const linked=await db.prepare('SELECT id FROM guardian_students WHERE owner=? AND student_id=?').bind(ctx.owner,ctx.studentId).first();if(linked)throw new FamilyError('Родитель уже подключён. Сначала отзовите текущий доступ.',409);
  const token=randomToken(),now=Date.now(),id=crypto.randomUUID();
  await db.batch([
   db.prepare("UPDATE guardian_invites SET status='revoked' WHERE owner=? AND student_id=? AND status='pending'").bind(ctx.owner,ctx.studentId),
   db.prepare("INSERT INTO guardian_invites(id,token_hash,owner,student_id,status,expires,created) VALUES(?,?,?,?,'pending',?,?)").bind(id,await hashSecret(token),ctx.owner,ctx.studentId,now+INVITE_TTL,now)
  ]);
  return familyJson({state:'pending',token,expires:now+INVITE_TTL});
 }catch(error){const e=error as FamilyError;return familyJson({error:e.message||'Не удалось создать приглашение.'},e.status||503)}
}
export async function DELETE(req:Request){
 if(!sameOrigin(req))return familyJson({error:'Запрос недоступен.'},403);
 try{
  const body=await req.json() as {studentId?:unknown},ctx=await context(req,body.studentId),db=database();
  const linked=await db.prepare('SELECT guardian_id FROM guardian_students WHERE owner=? AND student_id=?').bind(ctx.owner,ctx.studentId).first<{guardian_id:string}>();
  await db.batch([
   db.prepare("UPDATE guardian_invites SET status='revoked' WHERE owner=? AND student_id=? AND status='pending'").bind(ctx.owner,ctx.studentId),
   db.prepare('DELETE FROM guardian_students WHERE owner=? AND student_id=?').bind(ctx.owner,ctx.studentId)
  ]);
  if(linked){const remaining=await db.prepare('SELECT id FROM guardian_students WHERE guardian_id=? LIMIT 1').bind(linked.guardian_id).first();if(!remaining)await db.prepare('DELETE FROM guardian_sessions WHERE guardian_id=?').bind(linked.guardian_id).run()}
  return familyJson({state:'none'});
 }catch(error){const e=error as FamilyError;return familyJson({error:e.message||'Не удалось отозвать доступ.'},e.status||503)}
}
