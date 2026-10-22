import {database} from '@/lib/server';
import {FAMILY_COOKIE,clearSessionCookie,familyJson,hashSecret,sameOrigin} from '@/lib/family';
export async function POST(req:Request){
 if(!sameOrigin(req))return familyJson({error:'Запрос недоступен.'},403);
 const raw=(req.headers.get('cookie')||'').split(';').map(value=>value.trim()).find(value=>value.startsWith(FAMILY_COOKIE+'='))?.slice(FAMILY_COOKIE.length+1);
 if(raw)await database().prepare('DELETE FROM guardian_sessions WHERE token_hash=?').bind(await hashSecret(raw)).run();
 const response=familyJson({ok:true});response.headers.append('Set-Cookie',clearSessionCookie(req));return response;
}
