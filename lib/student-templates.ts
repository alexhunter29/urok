import {attends,endTime,money,statement,studentAmount,type Data,type Lesson,type Student,type StudentTemplate,type TemplateBlock} from './model';

let presetBlockId=0;
const block=(kind:TemplateBlock['kind'],text=''):TemplateBlock=>({id:`preset-block-${++presetBlockId}`,kind,text,enabled:true});
export const blockLabels:Record<TemplateBlock['kind'],string>={text:'Текст',student:'Данные учеников',lessons:'История занятий',balance:'Расчёт по ученикам',schedule:'Расписание',changes:'Переносы и отмены',summary:'Итоги периода'};
export const presetTemplates:StudentTemplate[]=[
 {id:'preset-family',name:'Семейный счёт',category:'finance',blocks:[block('text','Счёт за {период}\nЗдравствуйте, {получатель}! Направляю расчёт занятий.'),block('student'),block('lessons'),block('balance'),block('summary'),block('text','Спасибо! {преподаватель}')]},
 {id:'preset-personal',name:'Счёт ученику',category:'finance',blocks:[block('text','Занятия за {период}\nЗдравствуйте, {получатель}!'),block('lessons'),block('balance'),block('text','К оплате: {сумма}. Спасибо!')]},
 {id:'preset-report',name:'Подробный отчёт',category:'finance',blocks:[block('text','Отчёт по занятиям · {период}'),block('student'),block('lessons'),block('balance'),block('summary')]},
 {id:'preset-short',name:'Краткое сообщение об оплате',category:'message',blocks:[block('text','Здравствуйте, {получатель}! За {период} по занятиям {ученики} к оплате {сумма}.\nСпасибо! {преподаватель}')]},
 {id:'preset-reminder',name:'Напоминание об оплате',category:'message',blocks:[block('text','Здравствуйте, {получатель}! Напоминаю об оплате занятий за {период}: {сумма}.\nЕсли уже оплатили, пожалуйста, сообщите мне.')]},
 {id:'preset-schedule',name:'Расписание на месяц',category:'schedule',blocks:[block('text','Расписание занятий · {период}'),block('student'),block('schedule'),block('text','Если понадобится перенести занятие, напишите мне заранее.')]},
 {id:'preset-month',name:'Итоги месяца',category:'message',blocks:[block('text','Итоги занятий · {период}'),block('student'),block('summary'),block('text','Спасибо за совместную работу!')]},
 {id:'preset-change',name:'Переносы и отмены',category:'message',blocks:[block('text','Здравствуйте, {получатель}! Изменения в расписании за {период}:'),block('changes'),block('text','Пожалуйста, проверьте актуальные даты.')]},
];
export const copyTemplate=(template:StudentTemplate):StudentTemplate=>({...template,id:crypto.randomUUID(),blocks:template.blocks.map(b=>({...b,id:crypto.randomUUID()}))});

export function substitute(value:string,data:Data,students:Student[],month:string,recipientId?:string){
 const period=new Date(month+'-01T12:00:00').toLocaleDateString('ru-RU',{month:'long',year:'numeric'});
 const recipient=students.find(s=>s.id===recipientId)||students[0];
 const values:Record<string,string>={период:period,получатель:recipient?.name||'',ученики:students.map(s=>s.name).join(', '),преподаватель:data.profile?.name||'Преподаватель',сумма:money(students.reduce((n,s)=>n+statement(data,s.id,month).due,0))};
 return value.replace(/\{(период|получатель|ученики|преподаватель|сумма)\}/g,(_,key:string)=>values[key]);
}
function status(lesson:Lesson,studentId:string){
 if(lesson.status==='planned')return 'Запланировано';
 if(lesson.status==='cancelled')return 'Отменено';
 if(lesson.status==='rescheduled')return lesson.rescheduledBy==='student'?'Перенесено по просьбе ученика':'Перенесено';
 if(lesson.status==='missed_paid')return 'Неявка · к оплате';
 if(lesson.attendance?.[studentId]==='absent_paid')return 'Отсутствовал · к оплате';
 if(lesson.attendance?.[studentId]==='absent_free')return 'Отсутствовал · без оплаты';
 return 'Проведено';
}
const date=(value:string)=>new Date(value+'T12:00:00').toLocaleDateString('ru-RU',{day:'numeric',month:'long'});
export function renderBlock(b:TemplateBlock,data:Data,students:Student[],month:string,recipientId?:string){
 if(!b.enabled||!students.length)return '';
 const lessons=(s:Student)=>data.lessons.filter(l=>l.date.startsWith(month)&&attends(l,s.id)).sort((a,c)=>(a.date+a.start).localeCompare(c.date+c.start));
 if(b.kind==='text')return substitute(b.text,data,students,month,recipientId);
 if(b.kind==='student')return students.map(s=>`${s.name}${s.subject?` · ${s.subject}`:''}${s.parentName?` · Родитель: ${s.parentName}`:''}`).join('\n');
 if(b.kind==='lessons')return students.map(s=>{const list=lessons(s);return `${s.name}\n${list.length?list.map(l=>`${date(l.date)}, ${l.start}–${endTime(l)} · ${status(l,s.id)} · ${money(l.status==='done'||l.status==='missed_paid'?studentAmount(l,s.id):0)}`).join('\n'):'За период занятий нет.'}`}).join('\n\n');
 if(b.kind==='schedule')return students.map(s=>{const list=lessons(s).filter(l=>l.status==='planned'||l.status==='done');return `${s.name}\n${list.length?list.map(l=>`${date(l.date)}, ${l.start}–${endTime(l)} · ${status(l,s.id)}`).join('\n'):'Занятий в расписании нет.'}`}).join('\n\n');
 if(b.kind==='changes')return students.map(s=>{const list=lessons(s).filter(l=>l.status==='rescheduled'||l.status==='cancelled');return `${s.name}\n${list.length?list.map(l=>{const target=l.rescheduledToId?data.lessons.find(next=>next.id===l.rescheduledToId):undefined;return `${date(l.date)}, ${l.start} · ${status(l,s.id)}${target?` → ${date(target.date)}, ${target.start}`:''}`}).join('\n'):'Переносов и отмен нет.'}`}).join('\n\n');
 if(b.kind==='balance')return students.map(s=>{const a=statement(data,s.id,month);return `${s.name}: на начало ${money(a.opening)} · начислено ${money(a.billed)} · оплачено ${money(a.received)} · к оплате ${money(a.due)}${a.credit?` · аванс ${money(a.credit)}`:''}`}).join('\n');
 const total=students.reduce((a,s)=>{const b=statement(data,s.id,month);a.billed+=b.billed;a.received+=b.received;a.due+=b.due;return a},{billed:0,received:0,due:0});
 const done=students.reduce((n,s)=>n+lessons(s).filter(l=>l.status==='done').length,0),cancelled=students.reduce((n,s)=>n+lessons(s).filter(l=>l.status==='cancelled').length,0),moved=students.reduce((n,s)=>n+lessons(s).filter(l=>l.status==='rescheduled').length,0),minutes=students.reduce((n,s)=>n+lessons(s).filter(l=>l.status==='done').reduce((a,l)=>a+(l.actualMinutes??l.minutes),0),0);
 return `Проведено: ${done} · ${minutes} мин · перенесено: ${moved} · отменено: ${cancelled}\nНачислено: ${money(total.billed)} · оплачено: ${money(total.received)} · к оплате: ${money(total.due)}`;
}
export function renderTemplate(t:StudentTemplate,data:Data,students:Student[],month:string,recipientId?:string){return t.blocks.map(b=>renderBlock(b,data,students,month,recipientId)).filter(Boolean).join('\n\n')}
