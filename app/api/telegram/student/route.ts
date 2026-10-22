import {database} from '@/lib/server';
import {studentContext,botFor,json,sameOrigin} from '@/lib/telegram';
export async function POST(req:Request){if(!sameOrigin(req))return json({error:'Запрос недоступен'},403);try{const body:any=await req.json(),ctx=await studentContext(body.token);if(!ctx)return json({error:'Ссылка недействительна'},404);const bot=await botFor(ctx.owner),db=database(),id=ctx.owner+':'+ctx.student.id;
 if(body.action==='stop'){await db.prepare('DELETE FROM telegram_links WHERE id=?').bind(id).run();return json({connected:false,available:!!bot?.enabled})}
 const row=await db.prepare('SELECT active,share_token FROM telegram_links WHERE id=?').bind(id).first<{active:number;share_token:string}>();const connected=!!(row?.active&&row.share_token===body.token);
 if(body.action==='status')return json({connected,available:!!bot?.enabled});
 if(body.action!=='link'||!bot?.enabled)return json({error:'Преподаватель ещё не включил Telegram'},400);
 if(connected)return json({connected:true,available:true});const code=crypto.randomUUID().replaceAll('-','');await db.prepare('INSERT INTO telegram_links(id,owner,student_id,share_token,code,expires,active) VALUES(?,?,?,?,?,?,0) ON CONFLICT(id) DO UPDATE SET share_token=excluded.share_token,code=excluded.code,expires=excluded.expires,active=0,chat_id=NULL').bind(id,ctx.owner,ctx.student.id,body.token,code,Date.now()+900000).run();return json({url:'https://t.me/'+bot.username+'?start='+code,connected:false,available:true});
 }catch{return json({error:'Не удалось обновить подключение Telegram'},503)}}
