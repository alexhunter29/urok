export type TeacherProfile={name:string;practice:string;subject:string;email:string;phone:string;bio:string;rate:number;mode:'hour'|'lesson';minutes:number};
export type Slot={id:string;date:string;start:string;minutes:number};
export type Group={id:string;name:string;studentIds:string[]};
export type TaskList={id:string;name:string};
export type Task={id:string;listId:string;title:string;done:boolean;date:string;studentId:string};
export type Expense={id:string;date:string;amount:number;category:string;note:string};
export type Resource={id:string;name:string;url:string};
export type Student={id:string;name:string;subject:string;rate:number;mode:'hour'|'lesson';minutes?:number;color:number;meeting:string;materials:string;token:string;avatar?:string;birthDate?:string;phone?:string;email?:string;parentName?:string;parentPhone?:string;goals?:string;learning?:string;privateNote?:string;archived?:boolean;shareFinance?:boolean};
export type Attendance='present'|'absent_free'|'absent_paid';
export type Move={fromDate:string;fromStart:string;toDate:string;toStart:string;at:string};
export type Lesson={id:string;studentId:string;date:string;start:string;minutes:number;rate:number;mode:'hour'|'lesson';status:'planned'|'done'|'cancelled'|'rescheduled'|'missed_paid';paid:boolean;note:string;actualMinutes?:number;attendance?:Record<string,Attendance>;packageRefs?:Record<string,string>;packagePrices?:Record<string,number>;moves?:Move[];participantIds?:string[];groupId?:string;bookingId?:string;homework?:string;summary?:string;shareSummary?:boolean;rating?:number;progress?:number;shareProgress?:boolean;seriesId?:string;weeklyRuleId?:string;rescheduledBy?:'student'|'teacher'|'unspecified';rescheduledToId?:string;rescheduledFromId?:string};
export type WeeklyRule={id:string;startDate:string;untilDate?:string;times:Record<string,string>;lesson:Lesson;excludedDates?:string[]};
export type Payment={id:string;studentId:string;date:string;amount:number;note:string};
export type PaymentDraftErrors={studentId?:string;amount?:string};
export type InvoiceTemplate={id:string;name:string;title:string;intro:string;footer:string;showLessons:boolean;showBalances:boolean;showSummary:boolean};
export type TemplateBlock={id:string;kind:'text'|'student'|'lessons'|'balance'|'schedule'|'changes'|'summary';text:string;enabled:boolean};
export type StudentTemplate={id:string;name:string;category:'finance'|'schedule'|'message';blocks:TemplateBlock[]};
export type Data={profile?:TeacherProfile;students:Student[];lessons:Lesson[];weeklyRules?:WeeklyRule[];autoReservedPackageIds?:string[];demo:boolean;payments?:Payment[];taskLists?:TaskList[];tasks?:Task[];expenses?:Expense[];resources?:Resource[];groups?:Group[];slots?:Slot[];packages?:LessonPackage[];invoiceTemplates?:InvoiceTemplate[];studentTemplates?:StudentTemplate[]};
export const money=(n:number)=>new Intl.NumberFormat('ru-RU',{maximumFractionDigits:2}).format(n)+' ₽';
export const formatDateRu=(value:string,options:Intl.DateTimeFormatOptions={day:'numeric',month:'long',year:'numeric'})=>{
 if(!/^\d{4}-\d{2}-\d{2}$/.test(value))return value;
 const date=new Date(value+'T12:00:00');
 return Number.isNaN(date.getTime())?value:new Intl.DateTimeFormat('ru-RU',options).format(date);
};
export const amount=(l:Lesson)=>Math.round((l.mode==='hour'?l.rate*(l.status==='done'?(l.actualMinutes??l.minutes):l.minutes)/60:l.rate)*100)/100;
export const moscowNow=()=>new Date(new Date().toLocaleString('en-US',{timeZone:'Europe/Moscow'}));
export const dayKey=(d:Date)=>`${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}-${String(d.getDate()).padStart(2,'0')}`;
export function validBirthDate(value:string,today=dayKey(moscowNow())){if(!/^\d{4}-\d{2}-\d{2}$/.test(value)||value>today)return false;const date=new Date(value+'T12:00:00');return !Number.isNaN(date.getTime())&&dayKey(date)===value&&Number(value.slice(0,4))>=1900}
export function birthdayAge(birthDate:string|undefined,today=dayKey(moscowNow())):number|null{
 if(!birthDate||!validBirthDate(birthDate,today))return null;
 const [year,month,day]=birthDate.split('-').map(Number),currentYear=Number(today.slice(0,4));
 // 29 февраля в невисокосный год отмечаем 1 марта.
 const anniversary=month===2&&day===29&&new Date(currentYear,1,29).getMonth()!==1?`${currentYear}-03-01`:`${currentYear}-${String(month).padStart(2,'0')}-${String(day).padStart(2,'0')}`;
 return anniversary===today?currentYear-year:null;
}
export function ageOnDate(birthDate:string|undefined,today=dayKey(moscowNow())):number|null{
 if(!birthDate||!validBirthDate(birthDate,today))return null;
 const [year,month,day]=birthDate.split('-').map(Number),currentYear=Number(today.slice(0,4));
 const anniversary=month===2&&day===29&&new Date(currentYear,1,29).getMonth()!==1?`${currentYear}-03-01`:`${currentYear}-${String(month).padStart(2,'0')}-${String(day).padStart(2,'0')}`;
 return currentYear-year-(today<anniversary?1:0);
}
export function yearsLabel(age:number){const last=age%10,teen=age%100;return `${age} ${teen>=11&&teen<=14?'лет':last===1?'год':last>=2&&last<=4?'года':'лет'}`}
export const endTime=(l:Pick<Lesson,'start'|'minutes'|'actualMinutes'|'status'>)=>{const [h,m]=l.start.split(':').map(Number);const t=h*60+m+(l.status==='done'?(l.actualMinutes??l.minutes):l.minutes);return `${String(Math.floor(t/60)).padStart(2,'0')}:${String(t%60).padStart(2,'0')}`};
export function demoData():Data{
 const now=moscowNow(),today=dayKey(now),monday=new Date(now);monday.setDate(monday.getDate()-((monday.getDay()+6)%7));
 const students:Student[]=[
  ['Алиса Смирнова','Английский · B1',1800,'hour'],['Михаил Волков','Математика · ОГЭ',2200,'hour'],['София Ким','Подготовка к IELTS',2500,'hour'],['Артём Соколов','Английский · A2',1500,'hour'],
  ['Полина Морозова','Русский язык · ОГЭ',1900,'hour'],['Даниил Орлов','Математика · 8 класс',2000,'hour'],['Ева Крылова','Разговорный английский',1300,'lesson'],['Максим Беляев','Физика · ЕГЭ',2300,'hour']
 ].map(([name,subject,rate,mode],i)=>({id:`demo-student-${i+1}`,name:String(name),subject:String(subject),rate:Number(rate),mode:mode as Student['mode'],color:i%4,meeting:'',materials:'',token:crypto.randomUUID()+crypto.randomUUID()}));
 const slots:[number,number,string,number][]=[
  [0,0,'09:00',60],[0,1,'11:00',45],[0,2,'14:00',90],[1,3,'10:00',60],[1,4,'12:00',60],
  [2,0,'09:00',60],[2,5,'11:00',60],[2,6,'14:00',60],[3,1,'10:00',45],[3,3,'12:00',60],[3,7,'15:00',90],
  [4,4,'09:00',60],[4,5,'11:00',60],[4,2,'14:00',90],[5,6,'10:00',60],[5,7,'12:00',60]
 ];
 const lessons:Lesson[]=[];
 for(let week=-5;week<=3;week++)for(let i=0;i<slots.length;i++){
  const [weekday,studentIndex,start,minutes]=slots[i],date=new Date(monday);date.setDate(date.getDate()+week*7+weekday);const dateString=dayKey(date);if(dateString>today&&week>2)continue;
  const student=students[studentIndex],status:Lesson['status']=dateString<today?(i===15&&week%3===0?'cancelled':'done'):'planned';
  const actualMinutes=status==='done'?[50,45,80,60,55,75][(i+week+20)%6]:undefined;
  lessons.push({id:`demo-lesson-${week+5}-${i}`,studentId:student.id,date:dateString,start,minutes,rate:student.rate,mode:student.mode,status,paid:false,note:'',...(actualMinutes?{actualMinutes}:{})});
 }
 const charges=new Map<string,number>();
 for(const lesson of lessons)if(lesson.status==='done'){const key=`${lesson.studentId}|${lesson.date.slice(0,7)}`;charges.set(key,(charges.get(key)||0)+amount(lesson))}
 const payments:Payment[]=[];
 for(const [key,total] of charges){const [studentId,month]=key.split('|'),ratio=month===today.slice(0,7)?[.6,.82,1,.45,.7,.9,.55,.75][Number(studentId.slice(-1))-1]:.94;const paid=Math.round(total*ratio*100)/100;if(paid<=0)continue;const lastDay=new Date(Number(month.slice(0,4)),Number(month.slice(5,7)),0).getDate(),day=month===today.slice(0,7)?Math.min(20,now.getDate(),lastDay):Math.min(27,lastDay);payments.push({id:`demo-payment-${studentId}-${month}`,studentId,date:`${month}-${String(day).padStart(2,'0')}`,amount:paid,note:'Демо-перевод'})}
 return {demo:true,profile:{name:'Демо-преподаватель',practice:'Моя онлайн-школа',subject:'Индивидуальные занятия',email:'',phone:'',bio:'',rate:1800,mode:'hour',minutes:60},students,lessons,payments};
}
function validInvoiceTemplates(value:unknown){return value===undefined||(Array.isArray(value)&&value.length<=30&&new Set(value.map((t:any)=>t?.id)).size===value.length&&value.every((t:any)=>t&&typeof t.id==='string'&&t.id.length<=80&&typeof t.name==='string'&&t.name.trim().length>0&&t.name.length<=80&&['title','intro','footer'].every(k=>typeof t[k]==='string'&&t[k].length<=2000)&&['showLessons','showBalances','showSummary'].every(k=>typeof t[k]==='boolean')))}
function validStudentTemplates(value:unknown){return value===undefined||(Array.isArray(value)&&value.length<=60&&new Set(value.map((t:any)=>t?.id)).size===value.length&&value.every((t:any)=>t&&typeof t.id==='string'&&t.id.length>0&&t.id.length<=80&&typeof t.name==='string'&&t.name.trim().length>0&&t.name.length<=80&&['finance','schedule','message'].includes(t.category)&&Array.isArray(t.blocks)&&t.blocks.length>0&&t.blocks.length<=30&&new Set(t.blocks.map((b:any)=>b?.id)).size===t.blocks.length&&t.blocks.every((b:any)=>b&&typeof b.id==='string'&&b.id.length<=80&&['text','student','lessons','balance','schedule','changes','summary'].includes(b.kind)&&typeof b.text==='string'&&b.text.length<=4000&&typeof b.enabled==='boolean')))}
export function validData(x:any):x is Data{return x&&typeof x.demo==='boolean'&&validInvoiceTemplates(x.invoiceTemplates)&&validStudentTemplates(x.studentTemplates)&&validProfile(x.profile)&&validPayments(x)&&validPackages(x)&&validExtras(x)&&validWeeklyRules(x)&&validAutoReservedPackages(x)&&Array.isArray(x.students)&&x.students.length<=500&&Array.isArray(x.lessons)&&x.lessons.length<=10000&&x.students.every((s:any)=>typeof s.id==='string'&&typeof s.name==='string'&&s.name.trim().length>0&&s.name.length<=100&&(s.shareFinance===undefined||typeof s.shareFinance==='boolean')&&(s.archived===undefined||typeof s.archived==='boolean')&&(s.avatar===undefined||(typeof s.avatar==='string'&&/^student-avatars\/[a-f0-9]{64}\/[0-9a-f-]{36}\.jpg$/.test(s.avatar)))&&(s.birthDate===undefined||(typeof s.birthDate==='string'&&(s.birthDate===''||validBirthDate(s.birthDate))))&&typeof s.subject==='string'&&Number.isFinite(s.rate)&&s.rate>=0&&s.rate<=1000000&&['hour','lesson'].includes(s.mode)&&(s.minutes===undefined||(Number.isInteger(s.minutes)&&s.minutes>=5&&s.minutes<=720))&&Number.isInteger(s.color)&&s.color>=0&&s.color<4&&['phone','email','parentName','parentPhone','goals','learning'].every(k=>s[k]===undefined||(typeof s[k]==='string'&&s[k].length<=2000))&&typeof s.token==='string'&&s.token.length>=32&&[s.meeting,s.materials].every((u:any)=>typeof u==='string'&&(!u||/^https:\/\//.test(u))))&&new Set(x.students.map((s:any)=>s.id)).size===x.students.length&&new Set(x.lessons.map((l:any)=>l.id)).size===x.lessons.length&&new Set(x.students.map((s:any)=>s.token)).size===x.students.length&&x.lessons.every((l:any)=>typeof l.id==='string'&&x.students.some((s:any)=>s.id===l.studentId)&&/^\d{4}-\d{2}-\d{2}$/.test(l.date)&&!isNaN(Date.parse(l.date))&&new Date(l.date).toISOString().slice(0,10)===l.date&&/^([01]\d|2[0-3]):[0-5]\d$/.test(l.start)&&Number.isInteger(l.minutes)&&l.minutes>=5&&l.minutes<=720&&Number(l.start.slice(0,2))*60+Number(l.start.slice(3))+l.minutes<=1440&&Number.isFinite(l.rate)&&l.rate>=0&&l.rate<=1000000&&['hour','lesson'].includes(l.mode)&&['planned','done','cancelled','rescheduled','missed_paid'].includes(l.status)&&(l.actualMinutes===undefined||(Number.isInteger(l.actualMinutes)&&l.actualMinutes>=5&&l.actualMinutes<=720&&Number(l.start.slice(0,2))*60+Number(l.start.slice(3))+l.actualMinutes<=1440))&&(l.participantIds===undefined||(Array.isArray(l.participantIds)&&l.participantIds.length>0&&l.participantIds.includes(l.studentId)&&new Set(l.participantIds).size===l.participantIds.length&&l.participantIds.every((id:any)=>x.students.some((s:any)=>s.id===id))))&&(l.groupId===undefined||(x.groups||[]).some((g:any)=>g.id===l.groupId))&&validAttendance(l)&&typeof l.paid==='boolean'&&typeof l.note==='string'&&l.note.length<=2000&&(l.homework===undefined||(typeof l.homework==='string'&&l.homework.length<=4000))&&(l.summary===undefined||(typeof l.summary==='string'&&l.summary.length<=1000))&&(l.shareSummary===undefined||typeof l.shareSummary==='boolean')&&(l.rating===undefined||(Number.isInteger(l.rating)&&l.rating>=1&&l.rating<=5))&&(l.progress===undefined||(Number.isInteger(l.progress)&&l.progress>=0&&l.progress<=100))&&(l.shareProgress===undefined||typeof l.shareProgress==='boolean')&&(l.seriesId===undefined||typeof l.seriesId==='string')&&(l.weeklyRuleId===undefined||(typeof l.weeklyRuleId==='string'&&(x.weeklyRules||[]).some((r:WeeklyRule)=>r.id===l.weeklyRuleId)))&&(l.rescheduledBy===undefined||['student','teacher','unspecified'].includes(l.rescheduledBy))&&(l.rescheduledToId===undefined||(typeof l.rescheduledToId==='string'&&l.rescheduledToId.length>0))&&(l.rescheduledFromId===undefined||(typeof l.rescheduledFromId==='string'&&l.rescheduledFromId.length>0)))}
export function repeatLessons(lesson:Lesson,count:number,interval:number):Lesson[]{if(!Number.isInteger(count)||count<1||count>24||![1,2].includes(interval))throw new Error('Проверьте параметры повтора');const seriesId=crypto.randomUUID();return Array.from({length:count},(_,i)=>{const d=new Date(lesson.date+'T12:00:00');d.setDate(d.getDate()+i*7*interval);return {...lesson,id:i?crypto.randomUUID():lesson.id,date:dayKey(d),status:i?'planned':lesson.status,paid:i?false:lesson.paid,seriesId:count>1?seriesId:lesson.seriesId}})}
export function hasOverlap(lessons:Lesson[]){const ls=[...lessons].filter(l=>l.status==='planned'||l.status==='done').sort((a,b)=>(a.date+a.start).localeCompare(b.date+b.start));return ls.some((l,i)=>{if(!i)return false;const p=ls[i-1];return p.date===l.date&&Number(p.start.slice(0,2))*60+Number(p.start.slice(3))+p.minutes>Number(l.start.slice(0,2))*60+Number(l.start.slice(3))})}
export type LessonConflict={candidate:Lesson;conflicting:Lesson;source:'existing'|'batch'};
export function findLessonConflicts(existing:Lesson[],candidates:Lesson[]):LessonConflict[]{
 const active=(lesson:Lesson)=>lesson.status==='planned'||lesson.status==='done';
 const minutes=(time:string)=>Number(time.slice(0,2))*60+Number(time.slice(3));
 const overlaps=(left:Lesson,right:Lesson)=>left.date===right.date&&minutes(left.start)<minutes(right.start)+right.minutes&&minutes(right.start)<minutes(left.start)+left.minutes;
 const conflicts:LessonConflict[]=[];
 candidates.forEach((candidate,index)=>{if(!active(candidate))return;
  for(const conflicting of existing){if(conflicting.id!==candidate.id&&active(conflicting)&&overlaps(candidate,conflicting))conflicts.push({candidate,conflicting,source:'existing'})}
  for(const conflicting of candidates.slice(0,index)){if(active(conflicting)&&overlaps(candidate,conflicting))conflicts.push({candidate,conflicting,source:'batch'})}
 });
 return conflicts;
}

export function monthGrid(anchor:Date){const first=new Date(anchor.getFullYear(),anchor.getMonth(),1,12);const last=new Date(anchor.getFullYear(),anchor.getMonth()+1,0,12);const offset=(first.getDay()+6)%7;const count=Math.ceil((offset+last.getDate())/7)*7;first.setDate(first.getDate()-offset);return Array.from({length:count},(_,i)=>{const d=new Date(first);d.setDate(d.getDate()+i);return d})}

const kopecks=(n:number)=>Math.round(n*100);
export function normalizePayments(data:Data):Data{
 if(!data.lessons.some(l=>l.paid))return data;
 const payments=[...(data.payments||[])];
 for(const lesson of data.lessons){if(lesson.paid&&amount(lesson)>0&&!payments.some(p=>p.id==='legacy:'+lesson.id))payments.push({id:'legacy:'+lesson.id,studentId:lesson.studentId,date:lesson.date,amount:amount(lesson),note:'Перенесено из отметки «Оплачено». Дата условная — дата занятия; при необходимости исправьте.'})}
 return {...data,payments,lessons:data.lessons.map(l=>l.paid?{...l,paid:false}:l)};
}
export function statement(data:Data,studentId:string,month:string){
 const d=normalizePayments(data),start=month+'-01',end=month+'-31';
 const charges=(before:boolean)=>d.lessons.filter(l=>attends(l,studentId)&&(l.status==='done'||l.status==='missed_paid')&&(before?l.date<start:l.date>=start&&l.date<=end)).reduce((n,l)=>n+kopecks(studentAmount(l,studentId)),0);
 const receipts=(before:boolean)=>(d.payments||[]).filter(p=>p.studentId===studentId&&(before?p.date<start:p.date>=start&&p.date<=end)).reduce((n,p)=>n+kopecks(p.amount),0);
 const opening=charges(true)-receipts(true),billed=charges(false),received=receipts(false),closing=opening+billed-received;
 return {opening:opening/100,billed:billed/100,received:received/100,closing:closing/100,due:Math.max(0,closing)/100,credit:Math.max(0,-closing)/100};
}
function validPayments(x:any){return x.payments===undefined||(Array.isArray(x.payments)&&x.payments.length<=20000&&new Set(x.payments.map((p:any)=>p?.id)).size===x.payments.length&&x.payments.every((p:any)=>p&&typeof p.id==='string'&&p.id.length>0&&Array.isArray(x.students)&&x.students.some((s:any)=>s.id===p.studentId)&&typeof p.date==='string'&&/^\d{4}-\d{2}-\d{2}$/.test(p.date)&&!isNaN(Date.parse(p.date))&&new Date(p.date).toISOString().slice(0,10)===p.date&&Number.isFinite(p.amount)&&p.amount>0&&p.amount<=12000000&&Math.abs(p.amount*100-Math.round(p.amount*100))<0.000001&&typeof p.note==='string'&&p.note.length<=2000))}

export function paymentDraftErrors(data:Pick<Data,'students'>,payment:Pick<Payment,'studentId'|'amount'>):PaymentDraftErrors{
 const errors:PaymentDraftErrors={};
 if(!data.students.some(student=>student.id===payment.studentId))errors.studentId='Выберите ученика, которому поступил платёж.';
 if(!Number.isFinite(payment.amount)||payment.amount<=0)errors.amount='Введите сумму больше 0 ₽.';
 else if(payment.amount>12000000)errors.amount='Сумма не может превышать 12 000 000 ₽.';
 else if(Math.abs(payment.amount*100-Math.round(payment.amount*100))>=0.000001)errors.amount='Укажите не больше двух знаков после запятой.';
 return errors;
}

export function parseDuration(text:string):number|null{
 const t=text.trim().toLowerCase().replace(',','.');let n:number;
 if(/^\d{1,2}:[0-5]\d$/.test(t)){const [h,m]=t.split(':').map(Number);n=h*60+m}
 else if(/^\d+(?:\.\d+)?\s*(ч|час|часа|часов|h)$/.test(t))n=Number.parseFloat(t)*60;
 else if(/^\d+\s*(мин|минут|м)?$/.test(t))n=Number.parseFloat(t);
 else return null;
 n=Math.round(n*1000000)/1000000;return Number.isInteger(n)&&n>=5&&n<=720?n:null;
}

export function nextLessonSlot(requestedDate:string|undefined,duration:number,now=moscowNow()){
 const today=dayKey(now),date=requestedDate&&requestedDate>today?requestedDate:today;
 if(date>today)return {date,start:'10:00'};
 const current=now.getHours()*60+now.getMinutes();
 const start=Math.ceil((current+15)/30)*30;
 if(start+duration>1440){const tomorrow=new Date(now);tomorrow.setDate(tomorrow.getDate()+1);return {date:dayKey(tomorrow),start:'10:00'}}
 return {date,start:`${String(Math.floor(start/60)).padStart(2,'0')}:${String(start%60).padStart(2,'0')}`};
}
export function selectedWeekdays(lesson:Lesson,count:number,interval:number,times:Record<string,string>):Lesson[]{
 const days=Object.keys(times).map(Number);if(count>24)throw Error('Можно создать не более 24 занятий за один раз');if(!days.length||days.some(d=>!Number.isInteger(d)||d<0||d>6)||!Number.isInteger(count)||count<1||![1,2].includes(interval))throw Error('Выберите дни и количество занятий');
 if(days.some(day=>!/^([01]\d|2[0-3]):[0-5]\d$/.test(times[day])||Number(times[day].slice(0,2))*60+Number(times[day].slice(3))+lesson.minutes>1440))throw Error('Проверьте время: занятие должно закончиться в тот же день');
 const base=new Date(lesson.date+'T12:00:00');const offset=(base.getDay()+6)%7;const seriesId=crypto.randomUUID();const result:Lesson[]=[];
 for(let i=0;result.length<count&&i<400;i++){const d=new Date(base);d.setDate(d.getDate()+i);const wd=(d.getDay()+6)%7;if(Math.floor((i+offset)/7)%interval===0&&days.includes(wd))result.push({...lesson,id:result.length?crypto.randomUUID():lesson.id,date:dayKey(d),start:times[wd],status:result.length?'planned':lesson.status,paid:false,actualMinutes:result.length?undefined:lesson.actualMinutes,attendance:result.length?undefined:lesson.attendance,moves:undefined,seriesId:count>1?seriesId:undefined})}
 return result;
}

function validWeeklyRules(data:any){return data.weeklyRules===undefined||(Array.isArray(data.weeklyRules)&&data.weeklyRules.length<=500&&new Set(data.weeklyRules.map((r:any)=>r?.id)).size===data.weeklyRules.length&&data.weeklyRules.every((r:any)=>r&&typeof r.id==='string'&&r.id.length>0&&validDate(r.startDate)&&(r.untilDate===undefined||validDate(r.untilDate))&&r.lesson&&r.times&&typeof r.times==='object'&&!Array.isArray(r.times)&&Object.keys(r.times).length>0&&Object.keys(r.times).length<=7&&Object.entries(r.times).every(([day,time])=>/^[0-6]$/.test(day)&&typeof time==='string'&&/^([01]\d|2[0-3]):[0-5]\d$/.test(time as string)&&Number((time as string).slice(0,2))*60+Number((time as string).slice(3))+r.lesson.minutes<=1440)&&typeof r.lesson.studentId==='string'&&data.students.some((s:any)=>s.id===r.lesson.studentId)&&Number.isInteger(r.lesson.minutes)&&r.lesson.minutes>=5&&r.lesson.minutes<=720&&Number.isFinite(r.lesson.rate)&&r.lesson.rate>=0&&r.lesson.rate<=1000000&&['hour','lesson'].includes(r.lesson.mode)&&(r.lesson.groupId===undefined||(data.groups||[]).some((g:any)=>g.id===r.lesson.groupId))&&(r.excludedDates===undefined||(Array.isArray(r.excludedDates)&&r.excludedDates.length<=5000&&r.excludedDates.every(validDate)))))}
export function extendWeeklySchedule(data:Data,now=moscowNow(),through?:string):Data{
 if(!data.weeklyRules?.length)return data;
 const horizon=new Date(now.getFullYear(),now.getMonth()+7,0,12);
 if(through&&validDate(through)&&through>dayKey(horizon))horizon.setTime(new Date(through+'T12:00:00').getTime());
 const lessons=[...data.lessons],existing=new Set(lessons.map(l=>l.id));
 for(const rule of data.weeklyRules){const first=new Date(rule.startDate+'T12:00:00');if(isNaN(first.getTime()))continue;
  for(let day=new Date(first);day<=horizon;day.setDate(day.getDate()+1)){const date=dayKey(day),weekday=(day.getDay()+6)%7,start=rule.times[weekday];if(!start||rule.untilDate&&date>rule.untilDate||rule.excludedDates?.includes(date))continue;
   const id=`weekly:${rule.id}:${date}`;if(existing.has(id))continue;
   lessons.push({...rule.lesson,id,weeklyRuleId:rule.id,date,start,status:'planned',paid:false,actualMinutes:undefined,attendance:undefined,packageRefs:undefined,packagePrices:undefined,moves:undefined,rescheduledToId:undefined,rescheduledFromId:undefined});existing.add(id);
  }
 }
 return lessons.length===data.lessons.length?data:{...data,lessons};
}
export function stopWeeklySchedule(data:Data,ruleId:string,fromDate:string):Data{
 const until=new Date(fromDate+'T12:00:00');until.setDate(until.getDate()-1);
 return {...data,weeklyRules:(data.weeklyRules||[]).map(r=>r.id===ruleId?{...r,untilDate:dayKey(until)}:r),lessons:data.lessons.filter(l=>l.weeklyRuleId!==ruleId||l.date<fromDate||l.status!=='planned')};
}
export function removeWeeklySchedule(data:Data,ruleId:string):Data{
 const rule=data.weeklyRules?.find(r=>r.id===ruleId);if(!rule)throw Error('Еженедельное расписание не найдено');
 const day=new Date(rule.startDate+'T12:00:00');day.setDate(day.getDate()-1);
 return {...data,weeklyRules:data.weeklyRules!.map(r=>r.id===ruleId?{...r,untilDate:dayKey(day)}:r),lessons:data.lessons.filter(l=>l.weeklyRuleId!==ruleId||l.status!=='planned')};
}
export function removeLegacySeries(data:Data,seriesId:string):Data{
 return {...data,lessons:data.lessons.filter(l=>l.seriesId!==seriesId||l.status!=='planned')};
}
export function editWeeklySchedule(data:Data,ruleId:string,fromDate:string,times:Record<string,string>,minutes:number,rate:number):Data{
 const rule=data.weeklyRules?.find(r=>r.id===ruleId);if(!rule||!validDate(fromDate)||!Number.isInteger(minutes)||minutes<5||minutes>720||!Number.isFinite(rate)||rate<0||rate>1000000)throw Error('Проверьте дату, длительность и тариф');
 if(!Object.keys(times).length||Object.keys(times).some(day=>!(/^[0-6]$/.test(day))||!/^([01]\d|2[0-3]):[0-5]\d$/.test(times[day])||clockMinutes(times[day])+minutes>1440))throw Error('Выберите дни и время: каждое занятие должно закончиться в тот же день');
 if(fromDate<rule.startDate||rule.untilDate&&fromDate>rule.untilDate)throw Error('Выберите дату действия текущего расписания');
 const ended=stopWeeklySchedule(data,ruleId,fromDate),newId=crypto.randomUUID();
 const nextRule:WeeklyRule={...rule,id:newId,startDate:fromDate,untilDate:undefined,times,lesson:{...rule.lesson,id:crypto.randomUUID(),minutes,rate,packageRefs:undefined,packagePrices:undefined},excludedDates:rule.excludedDates?.filter(date=>date>=fromDate)};
 const next=extendWeeklySchedule({...ended,weeklyRules:[...(ended.weeklyRules||[]),nextRule]});
 const candidates=next.lessons.filter(l=>l.weeklyRuleId===newId),conflicts=findLessonConflicts(next.lessons.filter(l=>l.weeklyRuleId!==newId),candidates);
 if(conflicts.length){const first=conflicts[0];throw Error(`Пересечение ${first.candidate.date} в ${first.candidate.start} с занятием в ${first.conflicting.start}. Измените день или время.`)}
 return next;
}

const validDate=(d:unknown):d is string=>typeof d==='string'&&/^\d{4}-\d{2}-\d{2}$/.test(d)&&!isNaN(Date.parse(d))&&new Date(d).toISOString().slice(0,10)===d;
const bounded=(s:unknown,max=2000):s is string=>typeof s==='string'&&s.length<=max;
function validExtras(x:any){
 if(!Array.isArray(x.students)||!x.students.every((student:any)=>student&&(student.privateNote===undefined||bounded(student.privateNote,2000))))return false;
 const arrays=['taskLists','tasks','expenses','resources','groups','slots'];
 if(!arrays.every(k=>x[k]===undefined||(Array.isArray(x[k])&&x[k].length<=10000&&x[k].every((v:any)=>v&&bounded(v.id,100)&&v.id.length>0)&&new Set(x[k].map((v:any)=>v.id)).size===x[k].length)))return false;
 return (x.slots||[]).every((v:any)=>validDate(v.date)&&typeof v.start==='string'&&/^([01]\d|2[0-3]):[0-5]\d$/.test(v.start)&&Number.isInteger(v.minutes)&&v.minutes>=5&&v.minutes<=720&&Number(v.start.slice(0,2))*60+Number(v.start.slice(3))+v.minutes<=1440)&&(x.groups||[]).every((v:any)=>bounded(v.name,100)&&v.name.trim()&&Array.isArray(v.studentIds)&&v.studentIds.length>0&&new Set(v.studentIds).size===v.studentIds.length&&v.studentIds.every((id:any)=>(x.students||[]).some((s:any)=>s.id===id)))&&(x.taskLists||[]).every((v:any)=>bounded(v.name,100)&&v.name.trim())&&(x.tasks||[]).every((v:any)=>bounded(v.title,500)&&v.title.trim()&&typeof v.done==='boolean'&&(v.date===''||validDate(v.date))&&(x.taskLists||[]).some((l:any)=>l.id===v.listId)&&(v.studentId===''||(x.students||[]).some((s:any)=>s.id===v.studentId)))&&(x.expenses||[]).every((v:any)=>validDate(v.date)&&Number.isFinite(v.amount)&&v.amount>0&&v.amount<=1000000&&Math.abs(v.amount*100-Math.round(v.amount*100))<0.000001&&bounded(v.category,100)&&v.category.trim()&&bounded(v.note))&&(x.resources||[]).every((v:any)=>bounded(v.name,100)&&v.name.trim()&&bounded(v.url)&&validHttps(v.url));
}
export function metrics(data:Data,from:string,to:string){
 const inRange=(d:string)=>d>=from&&d<=to,lessons=data.lessons.filter(l=>inRange(l.date)),done=lessons.filter(l=>l.status==='done'),missed=lessons.filter(l=>l.status==='missed_paid'),cancelled=lessons.filter(l=>l.status==='cancelled');
 const sum=(values:number[])=>values.reduce((n,v)=>n+Math.round(v*100),0)/100;
 const billed=sum([...done,...missed].map(l=>lessonTotal(l))),received=sum((data.payments||[]).filter(p=>inRange(p.date)).map(p=>p.amount)),expenses=sum((data.expenses||[]).filter(e=>inRange(e.date)).map(e=>e.amount)),minutes=done.reduce((n,l)=>n+(l.actualMinutes??l.minutes),0),days=Math.round((Date.parse(to)-Date.parse(from))/86400000)+1;
 return {billed,received,expenses,net:received-expenses,lessons:done.length,minutes,cancelled:cancelled.length,missed:missed.length,missedBilled:sum(missed.map(l=>lessonTotal(l))),lost:sum(cancelled.map(l=>lessonTotal(l))),students:new Set(done.flatMap(l=>(l.participantIds||[l.studentId]).filter(id=>!l.attendance?.[id]||l.attendance[id]==='present'))).size,daily:billed/days,hourly:minutes?sum(done.map(l=>lessonTotal(l)))/(minutes/60):0,lessonsDaily:done.length/days,minutesDaily:minutes/days};
}

function validHttps(url:string){try{const u=new URL(url);return u.protocol==='https:'&&!!u.hostname&&!u.username&&!u.password}catch{return false}}

export const attends=(l:Lesson,studentId:string)=>(l.participantIds||[l.studentId]).includes(studentId);

export function deleteStudents(data:Data,ids:ReadonlySet<string>):Data{
 const students=data.students.filter(student=>!ids.has(student.id));
 const groups=(data.groups||[]).map(group=>({...group,studentIds:group.studentIds.filter(id=>!ids.has(id))})).filter(group=>group.studentIds.length>0);
 const lessons=data.lessons.flatMap(lesson=>{
  const remaining=(lesson.participantIds||[lesson.studentId]).filter(id=>!ids.has(id));
  if(!remaining.length||lesson.groupId&&!groups.some(group=>group.id===lesson.groupId))return [];
  const keepKeys=<T,>(record:Record<string,T>|undefined)=>record&&Object.fromEntries(Object.entries(record).filter(([id])=>!ids.has(id))) as Record<string,T>;
  return [{...lesson,studentId:remaining.includes(lesson.studentId)?lesson.studentId:remaining[0],
   participantIds:lesson.participantIds?remaining:undefined,
   attendance:keepKeys(lesson.attendance),packageRefs:keepKeys(lesson.packageRefs),packagePrices:keepKeys(lesson.packagePrices)}];
 });
 const lessonIds=new Set(lessons.map(lesson=>lesson.id));
 const packages=(data.packages||[]).filter(pack=>!ids.has(pack.studentId));
 const packageIds=new Set(packages.map(pack=>pack.id));
 const weeklyRules=(data.weeklyRules||[]).flatMap(rule=>{const members=(rule.lesson.participantIds||[rule.lesson.studentId]).filter(id=>!ids.has(id));if(!members.length||rule.lesson.groupId&&!groups.some(group=>group.id===rule.lesson.groupId))return [];return [{...rule,lesson:{...rule.lesson,studentId:members.includes(rule.lesson.studentId)?rule.lesson.studentId:members[0],participantIds:rule.lesson.participantIds?members:undefined}}]});
 return {...data,students,groups,lessons:lessons.map(lesson=>({...lesson,
  rescheduledToId:lesson.rescheduledToId&&lessonIds.has(lesson.rescheduledToId)?lesson.rescheduledToId:undefined,
  rescheduledFromId:lesson.rescheduledFromId&&lessonIds.has(lesson.rescheduledFromId)?lesson.rescheduledFromId:undefined})),
  payments:(data.payments||[]).filter(payment=>!ids.has(payment.studentId)),
  packages,weeklyRules,autoReservedPackageIds:data.autoReservedPackageIds?.filter(id=>packageIds.has(id)),
  tasks:(data.tasks||[]).filter(task=>!ids.has(task.studentId))};
}

export function slotAvailable(data:Data,slot:Slot,now=moscowNow()){
 if(slot.date+'T'+slot.start<=dayKey(now)+'T'+now.toTimeString().slice(0,5))return false;
 const minute=(s:string)=>Number(s.slice(0,2))*60+Number(s.slice(3));
 return !data.lessons.some(l=>(l.status==='planned'||l.status==='done')&&l.date===slot.date&&minute(l.start)<minute(slot.start)+slot.minutes&&minute(slot.start)<minute(l.start)+l.minutes);
}
export function bookSlot(data:Data,studentId:string,slotId:string,now=moscowNow()):Data{
 const student=data.students.find(s=>s.id===studentId&&!s.archived),slot=data.slots?.find(s=>s.id===slotId);
 if(!student)throw Error('Запись недоступна для этого ученика');
 if(!slot||!slotAvailable(data,slot,now))throw Error('Это время уже занято или недоступно. Выберите другое окно.');
 if(data.lessons.length>=10000)throw Error('Преподавателю нужно освободить место в расписании');
 return {...data,slots:data.slots!.filter(s=>s.id!==slot.id),lessons:[...data.lessons,{id:crypto.randomUUID(),studentId,date:slot.date,start:slot.start,minutes:slot.minutes,rate:student.rate,mode:student.mode,status:'planned',paid:false,note:'',bookingId:slot.id}]};
}
export function studentView(data:Data,studentId:string,now=moscowNow()){
 const s=data.students.find(s=>s.id===studentId);if(!s)throw Error('Ученик не найден');const month=dayKey(now).slice(0,7);
 return {student:{name:s.name,subject:s.subject,meeting:s.meeting,materials:s.materials,color:s.color,archived:!!s.archived},lessons:data.lessons.filter(l=>attends(l,s.id)).map(l=>{const replacement=data.lessons.find(next=>next.id===l.rescheduledToId);return {date:l.date,start:l.start,minutes:l.minutes,actualMinutes:l.actualMinutes,status:l.status,homework:l.homework,...(l.status==='done'&&l.shareSummary&&l.summary?.trim()?{summary:l.summary}:{}),...(l.status==='done'&&l.shareProgress&&(!l.groupId||l.attendance?.[s.id]==='present')?{rating:l.rating,progress:l.progress}:{}),attendance:l.status==='done'?(l.attendance?.[s.id]||'present'):null,moves:l.moves?.map(({fromDate,fromStart,toDate,toStart})=>({fromDate,fromStart,toDate,toStart})),rescheduledTo:replacement?{date:replacement.date,start:replacement.start,status:replacement.status}:null,booked:!!l.bookingId,groupName:l.groupId?(data.groups||[]).find(group=>group.id===l.groupId)?.name||'Групповое занятие':null,...(s.shareFinance?{amount:studentAmount(l,s.id)}:{})}}),slots:s.archived?[]:(data.slots||[]).filter(slot=>slotAvailable(data,slot,now)).map(({id,date,start,minutes})=>({id,date,start,minutes,...(s.shareFinance?{amount:amount({minutes,rate:s.rate,mode:s.mode} as Lesson)}:{})})),finance:s.shareFinance?{month,balance:statement(data,s.id,month),payments:(normalizePayments(data).payments||[]).filter(p=>p.studentId===s.id).map(({date,amount})=>({date,amount}))}:null};
}

export function rescheduleLesson(data:Data,source:Lesson,targetDate:string,targetStart:string,at=new Date().toISOString()):Data{
 if(source.status!=='rescheduled'||!validDate(targetDate)||!/^([01]\d|2[0-3]):[0-5]\d$/.test(targetStart))throw Error('Выберите дату и время переноса');
 if(source.date===targetDate&&source.start===targetStart)throw Error('Выберите другое время для переноса');
 if(clockMinutes(targetStart)+source.minutes>1440)throw Error('Новое занятие должно закончиться в тот же день');
 const current=data.lessons.find(l=>l.id===source.rescheduledToId);
 if(current&&current.status!=='planned')throw Error('Новое занятие уже завершено или отменено. Откройте его отдельно.');
 const replacementId=current?.id||crypto.randomUUID();
 const basis=current||source;
 const validRefs=Object.entries(basis.packageRefs||{}).every(([,id])=>{const p=data.packages?.find(p=>p.id===id);return p&&p.starts<=targetDate&&p.expires>=targetDate&&p.minutes===basis.minutes});
 const replacement:Lesson=current?{...current,date:targetDate,start:targetStart,packageRefs:validRefs?current.packageRefs:undefined,packagePrices:validRefs?current.packagePrices:undefined}:{...source,id:replacementId,date:targetDate,start:targetStart,status:'planned',paid:false,actualMinutes:undefined,attendance:undefined,bookingId:undefined,seriesId:undefined,weeklyRuleId:undefined,rescheduledToId:undefined,rescheduledFromId:source.id,packageRefs:validRefs?source.packageRefs:undefined,packagePrices:validRefs?source.packagePrices:undefined,moves:[...(source.moves||[]),{fromDate:source.date,fromStart:source.start,toDate:targetDate,toStart:targetStart,at}]};
 const original={...source,rescheduledToId:replacementId};
 const lessons=[...data.lessons.filter(l=>l.id!==source.id&&l.id!==replacementId),original,replacement];
 if(hasOverlap(lessons))throw Error('Новое занятие пересекается с существующим. Выберите другое время.');
 return {...data,lessons};
}

export function studentAmount(l:Lesson,studentId:string){return !attends(l,studentId)||(l.status!=='missed_paid'&&l.attendance?.[studentId]==='absent_free')?0:(l.packagePrices?.[studentId]??amount(l))}
export function lessonTotal(l:Lesson){return (l.participantIds||[l.studentId]).reduce((n,id)=>n+Math.round(studentAmount(l,id)*100),0)/100}
export function attendanceLabel(l:Lesson,id:string){return l.status==='missed_paid'?'Неявка ученика · к оплате':l.status!=='done'?'':({present:'Присутствовал',absent_free:'Пропуск без оплаты',absent_paid:'Пропуск с оплатой'}[l.attendance?.[id]||'present'])}
function validAttendance(l:any){return l.attendance===undefined||(l.attendance&&typeof l.attendance==='object'&&!Array.isArray(l.attendance)&&Object.entries(l.attendance).every(([id,v])=>(l.participantIds||[l.studentId]).includes(id)&&['present','absent_free','absent_paid'].includes(v as string)))}
export function trackMoves(previous:Data,next:Data,at=new Date().toISOString()):Data{
 const before=new Map(previous.lessons.map(l=>[l.id,l]));
 return {...next,lessons:next.lessons.map(l=>{const old=before.get(l.id),moves=old?.moves||[];return {...l,moves:old&&(old.date!==l.date||old.start!==l.start)?[...moves,{fromDate:old.date,fromStart:old.start,toDate:l.date,toStart:l.start,at}]:moves}})};
}

export type SeriesLessonPatch=Partial<Pick<Lesson,'date'|'start'|'minutes'|'rate'|'mode'|'note'|'homework'>> & {status?:'cancelled'};
const lessonStart=(l:Pick<Lesson,'date'|'start'>)=>l.date+'T'+l.start;
const clockMinutes=(s:string)=>Number(s.slice(0,2))*60+Number(s.slice(3));
const shiftedDate=(date:string,delta:number)=>{const d=new Date(date+'T12:00:00');d.setDate(d.getDate()+delta);return dayKey(d)};
export function editSeriesFuture(data:Data,lessonId:string,patch:SeriesLessonPatch):Data{
 const source=data.lessons.find(l=>l.id===lessonId);
 if(!source||!source.seriesId||source.status!=='planned')throw Error('Можно менять только запланированную серию');
 const keys=Object.keys(patch);if(keys.some(k=>!['date','start','minutes','rate','mode','note','homework','status'].includes(k)))throw Error('Недопустимое поле серии');
 if(patch.status!==undefined&&patch.status!=='cancelled')throw Error('Недопустимый статус серии');
 if(patch.date!==undefined&&!validDate(patch.date))throw Error('Проверьте дату серии');
 if(patch.start!==undefined&&!/^([01]\d|2[0-3]):[0-5]\d$/.test(patch.start))throw Error('Проверьте время серии');
 if(patch.minutes!==undefined&&(!Number.isInteger(patch.minutes)||patch.minutes<5||patch.minutes>720))throw Error('Проверьте длительность серии');
 if(patch.rate!==undefined&&(!Number.isFinite(patch.rate)||patch.rate<0||patch.rate>1000000))throw Error('Проверьте тариф серии');
 if(patch.mode!==undefined&&!['hour','lesson'].includes(patch.mode))throw Error('Проверьте способ расчёта серии');
 if(patch.note!==undefined&&(!bounded(patch.note,2000)))throw Error('Заметка слишком длинная');
 if(patch.homework!==undefined&&(!bounded(patch.homework,4000)))throw Error('Домашнее задание слишком длинное');
 const sourceWeekday=(new Date(source.date+'T12:00:00').getDay()+6)%7;
 const dateDelta=patch.date===undefined?0:Math.round((Date.parse(patch.date)-Date.parse(source.date))/86400000);
 const startDelta=patch.start===undefined?0:clockMinutes(patch.start)-clockMinutes(source.start);
 const from=lessonStart(source);
 const affected=data.lessons.filter(l=>l.seriesId===source.seriesId&&l.status==='planned'&&lessonStart(l)>=from);
 if(!affected.some(l=>l.id===source.id))throw Error('Занятие серии недоступно');
 const packages=data.packages||[];
 if(patch.minutes!==undefined&&affected.some(l=>l.packageRefs&&Object.entries(l.packageRefs).some(([studentId,pid])=>{const p=packages.find(x=>x.id===pid&&x.studentId===studentId);return !p||p.minutes!==patch.minutes})))throw Error('Длительность несовместима с пакетом');
 if(patch.date!==undefined&&affected.some(l=>{const sameWeekday=(new Date(l.date+'T12:00:00').getDay()+6)%7===sourceWeekday;if(!sameWeekday)return false;const nextDate=shiftedDate(l.date,dateDelta);return Object.entries(l.packageRefs||{}).some(([studentId,pid])=>{const p=packages.find(x=>x.id===pid&&x.studentId===studentId);return !p||nextDate<p.starts||nextDate>p.expires})}))throw Error('Дата несовместима со сроком действия пакета');
 const nextLessons=data.lessons.map(l=>{
  if(!affected.some(a=>a.id===l.id))return l;
  const sameWeekday=(new Date(l.date+'T12:00:00').getDay()+6)%7===sourceWeekday;
  const nextDate=sameWeekday&&patch.date!==undefined?shiftedDate(l.date,dateDelta):l.date;
  const shiftedStart=clockMinutes(l.start)+startDelta;
  if(sameWeekday&&patch.start!==undefined&&(shiftedStart<0||shiftedStart>1439))throw Error('Проверьте время серии');
  const nextStart=sameWeekday&&patch.start!==undefined?`${String(Math.floor(shiftedStart/60)).padStart(2,'0')}:${String(shiftedStart%60).padStart(2,'0')}`:l.start;
  const changed={...l,date:nextDate,start:nextStart,...(patch.minutes===undefined?{}:{minutes:patch.minutes}),...(patch.rate===undefined?{}:{rate:patch.rate}),...(patch.mode===undefined?{}:{mode:patch.mode}),...(patch.note===undefined?{}:{note:patch.note}),...(patch.homework===undefined?{}:{homework:patch.homework}),...(patch.status===undefined?{}:{status:patch.status})};
  if(clockMinutes(changed.start)+changed.minutes>1440)throw Error('Занятие должно закончиться в тот же день');
  return changed;
 });
 if(nextLessons.length>10000)throw Error('Слишком много занятий');
 if(hasOverlap(nextLessons))throw Error('Занятия пересекаются');
 return {...data,lessons:nextLessons};
}
export function removeLessonsInRange(data:Data,from:string,to:string):Data{
 if(!validDate(from)||!validDate(to)||from>to)throw Error('Проверьте диапазон дат');
 const removed=data.lessons.filter(l=>l.status==='planned'&&l.date>=from&&l.date<=to);
 const exclusions=new Map<string,Set<string>>();
 for(const lesson of removed)if(lesson.weeklyRuleId){const dates=exclusions.get(lesson.weeklyRuleId)||new Set<string>();dates.add(lesson.date);exclusions.set(lesson.weeklyRuleId,dates)}
 return {...data,lessons:data.lessons.filter(l=>!removed.includes(l)),weeklyRules:data.weeklyRules?.map(rule=>exclusions.has(rule.id)?{...rule,excludedDates:[...new Set([...(rule.excludedDates||[]),...exclusions.get(rule.id)!])]}:rule)};
}
// Kept for imported workspaces and the regression suite that still model a holiday as cancellations.
export function cancelLessonsInRange(data:Data,from:string,to:string):Data{
 if(!validDate(from)||!validDate(to)||from>to)throw Error('Проверьте диапазон дат');
 return {...data,lessons:data.lessons.map(lesson=>lesson.status==='planned'&&lesson.date>=from&&lesson.date<=to?{...lesson,status:'cancelled' as const}:lesson)};
}
export function removeLesson(data:Data,id:string):Data{
 const lesson=data.lessons.find(l=>l.id===id);if(!lesson)return data;
 return {...data,lessons:data.lessons.filter(l=>l.id!==id).map(l=>l.rescheduledToId===id?{...l,rescheduledToId:undefined}:l),weeklyRules:data.weeklyRules?.map(rule=>rule.id===lesson.weeklyRuleId?{...rule,excludedDates:[...new Set([...(rule.excludedDates||[]),lesson.date])]}:rule)};
}

export function forecast(data:Data,studentId:string,month:string){
 const actual=statement(data,studentId,month),planned=data.lessons.filter(l=>attends(l,studentId)&&l.status==='planned'&&l.date.startsWith(month));
 const expected=planned.reduce((n,l)=>n+Math.round(studentAmount(l,studentId)*100),0)/100;
 const closing=Math.round((actual.closing+expected)*100)/100;
 return {...actual,expected,plannedCount:planned.length,projectedDue:Math.max(0,closing),projectedCredit:Math.max(0,-closing)};
}
export type LessonPackage={id:string;studentId:string;name:string;count:number;minutes:number;unitPrice:number;starts:string;expires:string;paymentId:string;active?:boolean};
export function packageUsage(data:Data,p:LessonPackage){const ls=data.lessons.filter(l=>l.packageRefs?.[p.studentId]===p.id&&(l.status==='planned'||l.status==='done'||l.status==='missed_paid')&&(l.status==='missed_paid'||l.attendance?.[p.studentId]!=='absent_free'));const used=ls.filter(l=>l.status==='done'||l.status==='missed_paid').length,missed=ls.filter(l=>l.status==='missed_paid').length,reserved=ls.filter(l=>l.status==='planned').length;return {used,missed,reserved,remaining:p.count-used,available:p.count-used-reserved}}
export function paidPackageForLesson(data:Data,lesson:Lesson,studentId:string):LessonPackage|undefined{
 const packageId=lesson.packageRefs?.[studentId];
 return packageId?(data.packages||[]).find(p=>p.id===packageId&&p.studentId===studentId&&(data.payments||[]).some(payment=>payment.id===p.paymentId)):undefined;
}
export type LessonFunding={kind:'package'|'advance'|'partial';covered:number;cost:number;packageName?:string};
export function lessonFunding(data:Data,studentId:string):Map<string,LessonFunding>{
 const result=new Map<string,LessonFunding>();
 const packagePayments=new Set((data.packages||[]).map(p=>p.paymentId));
 let available=(data.payments||[]).filter(p=>p.studentId===studentId&&!packagePayments.has(p.id)).reduce((sum,p)=>sum+Math.round(p.amount*100),0);
 const relevant=data.lessons.filter(l=>attends(l,studentId));
 for(const lesson of relevant){const pack=paidPackageForLesson(data,lesson,studentId);if(pack&&lesson.status==='planned')result.set(lesson.id,{kind:'package',covered:Math.round(pack.unitPrice*100),cost:Math.round(pack.unitPrice*100),packageName:pack.name})}
 // An advance first settles lessons that already took place, regardless of the date of payment.
 for(const lesson of relevant)if((lesson.status==='done'||lesson.status==='missed_paid')&&!paidPackageForLesson(data,lesson,studentId))available-=Math.round(studentAmount(lesson,studentId)*100);
 available=Math.max(0,available);
 const planned=relevant.filter(l=>l.status==='planned'&&!result.has(l.id)).sort((a,b)=>(a.date+a.start+a.id).localeCompare(b.date+b.start+b.id));
 for(const lesson of planned){const cost=Math.round(studentAmount(lesson,studentId)*100);if(cost<=0)continue;const covered=Math.min(available,cost);if(covered>0)result.set(lesson.id,{kind:covered===cost?'advance':'partial',covered,cost});available-=covered}
 return result;
}
function validAutoReservedPackages(data:any){return data.autoReservedPackageIds===undefined||(Array.isArray(data.autoReservedPackageIds)&&data.autoReservedPackageIds.length<=10000&&new Set(data.autoReservedPackageIds).size===data.autoReservedPackageIds.length&&data.autoReservedPackageIds.every((id:any)=>typeof id==='string'&&(data.packages||[]).some((p:any)=>p.id===id)))}
export function reserveExistingPaidPackages(data:Data):Data{
 let next=data;for(const p of data.packages||[]){if(p.active===false||next.autoReservedPackageIds?.includes(p.id))continue;next=reservePaidPackage(next,p.id);next={...next,autoReservedPackageIds:[...(next.autoReservedPackageIds||[]),p.id]}}return next;
}
export function reservePaidPackage(data:Data,packageId:string,lessonIds?:Set<string>):Data{
 const p=data.packages?.find(item=>item.id===packageId);if(!p||p.active===false)return data;
 let available=packageUsage(data,p).available;if(available<=0)return data;
 const eligible=data.lessons.filter(l=>(!lessonIds||lessonIds.has(l.id))&&l.status==='planned'&&attends(l,p.studentId)&&l.minutes===p.minutes&&l.date>=p.starts&&l.date<=p.expires&&!l.packageRefs?.[p.studentId]).sort((a,b)=>(a.date+a.start+a.id).localeCompare(b.date+b.start+b.id));
 const chosen=new Set(eligible.slice(0,available).map(l=>l.id));
 if(!chosen.size)return data;
 return {...data,lessons:data.lessons.map(l=>chosen.has(l.id)?{...l,packageRefs:{...l.packageRefs,[p.studentId]:p.id},packagePrices:{...l.packagePrices,[p.studentId]:p.unitPrice}}:l)};
}
export function setPackageActive(data:Data,packageId:string,active:boolean):Data{
 const pack=data.packages?.find(p=>p.id===packageId);if(!pack)return data;
 const packages=data.packages!.map(p=>p.id===packageId?{...p,active}:p);
 if(active)return reservePaidPackage({...data,packages,autoReservedPackageIds:[...new Set([...(data.autoReservedPackageIds||[]),packageId])]},packageId);
 const lessons=data.lessons.map(lesson=>{
  if(lesson.status!=='planned'||lesson.packageRefs?.[pack.studentId]!==packageId)return lesson;
  const packageRefs={...lesson.packageRefs},packagePrices={...lesson.packagePrices};delete packageRefs[pack.studentId];delete packagePrices[pack.studentId];
  return {...lesson,packageRefs,packagePrices};
 });
 return {...data,packages,lessons};
}
function validPackages(x:any){
 const ps=x.packages??[];if(!Array.isArray(x.students)||!Array.isArray(x.lessons)||!Array.isArray(ps)||ps.length>10000||new Set(ps.map((p:any)=>p?.id)).size!==ps.length)return false;
 if(!ps.every((p:any)=>p&&bounded(p.id,100)&&bounded(p.name,100)&&p.name.trim()&&(x.students||[]).some((s:any)=>s.id===p.studentId)&&(p.active===undefined||typeof p.active==='boolean')&&Number.isInteger(p.count)&&p.count>0&&p.count<=200&&Number.isInteger(p.minutes)&&p.minutes>=5&&p.minutes<=720&&Number.isFinite(p.unitPrice)&&p.unitPrice>0&&p.unitPrice<=1000000&&Number.isInteger(Math.round(p.unitPrice*1000000)/10000)&&validDate(p.starts)&&validDate(p.expires)&&p.expires>=p.starts&&(x.payments||[]).some((v:any)=>v.id===p.paymentId&&v.studentId===p.studentId&&Math.round(v.amount*100)===Math.round(p.unitPrice*100)*p.count)))return false;
 return (x.lessons||[]).every((l:any)=>{
 if(l.packagePrices!==undefined&&(!l.packagePrices||typeof l.packagePrices!=='object'||Array.isArray(l.packagePrices)))return false;
 if(l.packageRefs===undefined)return l.packagePrices===undefined||Object.keys(l.packagePrices).length===0;
 if(!l.packageRefs||typeof l.packageRefs!=='object'||Array.isArray(l.packageRefs))return false;
 if(Object.keys(l.packagePrices||{}).some(id=>!l.packageRefs[id]))return false;
 return Object.entries(l.packageRefs).every(([id,pid])=>{const p=ps.find((p:any)=>p.id===pid&&p.studentId===id);return p&&attends(l,id)&&l.packagePrices?.[id]===p.unitPrice&&l.minutes===p.minutes&&l.date>=p.starts&&l.date<=p.expires});
 })&&ps.every((p:LessonPackage)=>packageUsage(x,p).available>=0);
}

function validProfile(p:any){return p===undefined||!!(p&&typeof p==='object'&&!Array.isArray(p)&&typeof p.name==='string'&&p.name.trim()&&p.name.length<=100&&typeof p.practice==='string'&&p.practice.trim()&&p.practice.length<=100&&bounded(p.subject,200)&&bounded(p.email,200)&&(!p.email||/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(p.email))&&bounded(p.phone,100)&&bounded(p.bio,2000)&&Number.isFinite(p.rate)&&p.rate>=0&&p.rate<=1000000&&Math.abs(p.rate*100-Math.round(p.rate*100))<0.000001&&['hour','lesson'].includes(p.mode)&&Number.isInteger(p.minutes)&&p.minutes>=5&&p.minutes<=720)}
