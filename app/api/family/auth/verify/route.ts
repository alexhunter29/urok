import {database} from '@/lib/server';
import {FamilyError,acceptInvite,createGuardianSession,familyJson,hashSecret,inviteByToken,normalizeEmail,sameOrigin,sessionCookie} from '@/lib/family';
export async function POST(req:Request){
 if(!sameOrigin(req))return familyJson({error:'Запрос недоступен.'},403);
 try{
  const body=await req.json() as {email?:unknown;code?:unknown;inviteToken?:unknown},email=normalizeEmail(body.email);
  if(!email||typeof body.code!=='string'||!/^[0-9]{6}$/.test(body.code))throw new FamilyError('Проверьте email и шестизначный код.');
  const db=database(),now=Date.now(),code=await db.prepare('SELECT id,code_hash,attempts,expires FROM guardian_login_codes WHERE email=? ORDER BY created DESC LIMIT 1').bind(email).first<{id:string;code_hash:string;attempts:number;expires:number}>();
  if(!code||code.expires<=now||code.attempts>=5)throw new FamilyError('Код истёк. Запросите новый.',410);
  if(await hashSecret(`${code.id}:${email}:${body.code}`)!==code.code_hash){await db.prepare('UPDATE guardian_login_codes SET attempts=attempts+1 WHERE id=?').bind(code.id).run();throw new FamilyError(code.attempts>=4?'Код больше недействителен. Запросите новый.':'Неверный код. Попробуйте ещё раз.');}
  let account=await db.prepare('SELECT id,email,owner,created FROM guardian_accounts WHERE email=?').bind(email).first<{id:string;email:string;owner:string;created:number}>();
  const invite=body.inviteToken?await inviteByToken(body.inviteToken):null;
  if(!account){if(!invite||invite.status!=='pending'||invite.expires<=now)throw new FamilyError('Для создания кабинета нужно действующее приглашение.',403);account={id:crypto.randomUUID(),email,owner:invite.owner,created:now};await db.prepare('INSERT INTO guardian_accounts(id,email,owner,created) VALUES(?,?,?,?)').bind(account.id,email,account.owner,now).run()}
  if(invite&&invite.owner!==account.owner)throw new FamilyError('Этот аккаунт относится к другому преподавателю.',409);
  if(body.inviteToken)await acceptInvite(account,body.inviteToken);
  await db.prepare('DELETE FROM guardian_login_codes WHERE email=?').bind(email).run();
  const token=await createGuardianSession(account.id),response=familyJson({ok:true});response.headers.append('Set-Cookie',sessionCookie(req,token));return response;
 }catch(error){const e=error as FamilyError;return familyJson({error:e.message||'Не удалось войти.'},e.status||503)}
}
