import {database} from '@/lib/server';
import {validData,Student,trackMoves,Data,demoData,hasOverlap,extendWeeklySchedule,reserveExistingPaidPackages} from '@/lib/model';
export async function GET(req:Request){
 const owner=req.headers.get('oai-authenticated-user-id');
 if(!owner)return Response.json({error:'Войдите в аккаунт для доступа к расписанию'},{status:401});
 try{
  const db=database();let row=await db.prepare('SELECT data,revision FROM workspaces WHERE owner=?').bind(owner).first<{data:string;revision:number}>();
  if(!row){const seed=demoData(),serialized=JSON.stringify(seed);if(!validData(seed)||hasOverlap(seed.lessons))throw Error('Демо-данные не прошли проверку');await db.batch([db.prepare('INSERT OR IGNORE INTO workspaces(owner,data,revision) VALUES(?,?,0)').bind(owner,serialized),...seed.students.map(s=>db.prepare('INSERT OR IGNORE INTO shares(token,owner,student_id) SELECT ?,?,? WHERE EXISTS (SELECT 1 FROM workspaces WHERE owner=? AND revision=0 AND data=?)').bind(s.token,owner,s.id,owner,serialized))]);row=await db.prepare('SELECT data,revision FROM workspaces WHERE owner=?').bind(owner).first<{data:string;revision:number}>();if(row&&row.data!==serialized){const winning:Data=JSON.parse(row.data);await db.batch(winning.students.map(s=>db.prepare('INSERT OR IGNORE INTO shares(token,owner,student_id) SELECT ?,?,? WHERE EXISTS (SELECT 1 FROM workspaces WHERE owner=? AND revision=? AND data=?)').bind(s.token,owner,s.id,owner,row!.revision,row!.data)));}}
  return Response.json(row?{data:reserveExistingPaidPackages(extendWeeklySchedule(JSON.parse(row.data))),revision:row.revision}:{data:{students:[],lessons:[],demo:false},revision:0},{headers:{'Cache-Control':'no-store'}});
 }catch{return Response.json({error:'Не удалось загрузить расписание. Попробуйте ещё раз.'},{status:503})}
}
export async function PUT(req:Request){
 const owner=req.headers.get('oai-authenticated-user-id');
 if(!owner)return Response.json({error:'Войдите в аккаунт'},{status:401});
 if(req.headers.get('origin')&&req.headers.get('origin')!==new URL(req.url).origin)return new Response(null,{status:403});
 try{
  const body:any=await req.json();
  if(!validData(body.data)||!Number.isInteger(body.revision))return Response.json({error:'Проверьте даты, тарифы, ссылки и остаток пакета. Для пакета должны совпадать срок действия и плановая длительность; число занятий не должно превышать остаток.'},{status:400});
  body.data=reserveExistingPaidPackages(extendWeeklySchedule(body.data));
  if(!validData(body.data))return Response.json({error:'Слишком много занятий в расписании. Остановите ненужные еженедельные повторы.'},{status:400});
  const active=[...body.data.lessons].filter(l=>l.status==='planned'||l.status==='done').sort((a,b)=>(a.date+a.start).localeCompare(b.date+b.start));
  for(let i=1;i<active.length;i++){const a=active[i-1],b=active[i];if(a.date===b.date&&Number(a.start.slice(0,2))*60+Number(a.start.slice(3))+a.minutes>Number(b.start.slice(0,2))*60+Number(b.start.slice(3)))return Response.json({error:'Занятия пересекаются. Выберите свободное время.'},{status:400})}
  const db=database();const previous=await db.prepare('SELECT data FROM workspaces WHERE owner=?').bind(owner).first<{data:string}>();body.data=trackMoves(previous?JSON.parse(previous.data):{students:[],lessons:[],demo:false},body.data);const serialized=JSON.stringify(body.data),next=body.revision+1;
  const condition='EXISTS (SELECT 1 FROM workspaces WHERE owner=? AND revision=? AND data=?)';
  const result=await db.batch([
   db.prepare('INSERT OR IGNORE INTO workspaces(owner,data,revision) VALUES(?,?,0)').bind(owner,JSON.stringify({students:[],lessons:[],demo:false})),
   db.prepare('UPDATE workspaces SET data=?, revision=revision+1 WHERE owner=? AND revision=?').bind(serialized,owner,body.revision),
   db.prepare('DELETE FROM shares WHERE owner=? AND '+condition).bind(owner,owner,next,serialized),
   ...body.data.students.map((s:Student)=>db.prepare('INSERT INTO shares(token,owner,student_id) SELECT ?,?,? WHERE '+condition).bind(s.token,owner,s.id,owner,next,serialized)),
   db.prepare('DELETE FROM guardian_invites WHERE owner=? AND NOT EXISTS (SELECT 1 FROM shares WHERE shares.owner=guardian_invites.owner AND shares.student_id=guardian_invites.student_id)').bind(owner),
   db.prepare('DELETE FROM guardian_students WHERE owner=? AND NOT EXISTS (SELECT 1 FROM shares WHERE shares.owner=guardian_students.owner AND shares.student_id=guardian_students.student_id)').bind(owner)
  ]);
  if(!result[1].meta.changes)return Response.json({error:'Расписание изменено в другой вкладке. Обновите страницу перед сохранением.'},{status:409});
  return Response.json({revision:next,data:body.data});
 }catch{return Response.json({error:'Не удалось сохранить изменения. Ваши поля не сброшены — попробуйте ещё раз.'},{status:503})}
}
