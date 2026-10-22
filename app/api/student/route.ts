import {database} from '@/lib/server';
import {Data,studentView,bookSlot,extendWeeklySchedule} from '@/lib/model';
const headers={'Cache-Control':'no-store','Referrer-Policy':'no-referrer'};
async function resolve(token:unknown){
 if(typeof token!=='string'||token.length<32||token.length>200)return null;
 const db=database();const share=await db.prepare('SELECT owner,student_id FROM shares WHERE token=?').bind(token).first<{owner:string;student_id:string}>();if(!share)return null;
 const row=await db.prepare('SELECT data,revision FROM workspaces WHERE owner=?').bind(share.owner).first<{data:string;revision:number}>();if(!row)return null;
 const data:Data=extendWeeklySchedule(JSON.parse(row.data)),student=data.students.find(s=>s.id===share.student_id&&s.token===token);if(!student)return null;
 return {db,share,row,data,student};
}
export async function GET(req:Request){try{const ctx=await resolve(new URL(req.url).searchParams.get('token'));if(!ctx)return Response.json({error:'Ссылка не найдена или отозвана'},{status:404,headers});return Response.json(studentView(ctx.data,ctx.student.id),{headers})}catch{return Response.json({error:'Не удалось загрузить расписание'},{status:503,headers})}}
export async function POST(req:Request){
 if(req.headers.get('origin')!==new URL(req.url).origin)return Response.json({error:'Запрос недоступен'},{status:403,headers});
 try{
 const body=await req.json() as {token?:unknown;slotId?:unknown};if(typeof body.slotId!=='string'||body.slotId.length>100)return Response.json({error:'Выберите время'},{status:400,headers});
 const ctx=await resolve(body.token);if(!ctx)return Response.json({error:'Ссылка не найдена или отозвана'},{status:404,headers});
 let next:Data;try{next=bookSlot(ctx.data,ctx.student.id,body.slotId)}catch(e){return Response.json({error:(e as Error).message},{status:409,headers})}
 const result=await ctx.db.prepare('UPDATE workspaces SET data=?, revision=revision+1 WHERE owner=? AND revision=?').bind(JSON.stringify(next),ctx.share.owner,ctx.row.revision).run();
 if(!result.meta.changes)return Response.json({error:'Расписание изменилось. Обновите список свободного времени и повторите запись.'},{status:409,headers});
 return Response.json(studentView(next,ctx.student.id),{headers});
 }catch{return Response.json({error:'Не удалось подтвердить запись. Обновите расписание перед повторной попыткой.'},{status:503,headers})}
}
