import {database} from '@/lib/server';
import {CODE_TTL,FamilyError,codeRequestAllowed,deliverLoginCode,familyJson,hashSecret,inviteByToken,normalizeEmail,randomCode,sameOrigin} from '@/lib/family';
export async function POST(req:Request){
 if(!sameOrigin(req))return familyJson({error:'Запрос недоступен.'},403);
 let codeId='';
 try{
  const body=await req.json() as {email?:unknown;inviteToken?:unknown},email=normalizeEmail(body.email);if(!email)throw new FamilyError('Введите корректный email.');
  const db=database(),account=await db.prepare('SELECT id FROM guardian_accounts WHERE email=?').bind(email).first();
  const invite=body.inviteToken?await inviteByToken(body.inviteToken):null;
  if(!account&&(!invite||invite.status!=='pending'||invite.expires<=Date.now()))throw new FamilyError('Для первого входа откройте действующее приглашение преподавателя.',403);
  if(!await codeRequestAllowed(email))throw new FamilyError('Слишком много запросов. Попробуйте через 15 минут.',429);
  const code=randomCode(),now=Date.now();codeId=crypto.randomUUID();
  await db.prepare('INSERT INTO guardian_login_codes(id,email,code_hash,attempts,expires,created) VALUES(?,?,?,?,?,?)').bind(codeId,email,await hashSecret(`${codeId}:${email}:${code}`),0,now+CODE_TTL,now).run();
  const delivery=await deliverLoginCode(req,email,code);
  return familyJson({ok:true,...delivery});
 }catch(error){if(codeId)await database().prepare('DELETE FROM guardian_login_codes WHERE id=?').bind(codeId).run();const e=error as FamilyError;return familyJson({error:e.message||'Не удалось отправить код.'},e.status||503)}
}
