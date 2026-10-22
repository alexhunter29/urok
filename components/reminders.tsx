'use client';
import {Data,dayKey,formatDateRu,moscowNow,attends,endTime,money,statement} from '@/lib/model';
import {toast} from 'sonner';
export default function Reminders({data}:{data:Data}){
 const now=moscowNow(),today=dayKey(now),until=new Date(now.getTime()+86400000),from=today+'T'+now.toTimeString().slice(0,5),to=dayKey(until)+'T'+until.toTimeString().slice(0,5);
 const current={...data,lessons:data.lessons.filter(l=>l.date<=today),payments:data.payments?.filter(p=>p.date<=today)};
 const cards=data.students.filter(s=>!s.archived).flatMap(s=>{
 const items:{id:string;name:string;title:string;text:string}[]=[];
 for(const l of data.lessons.filter(l=>attends(l,s.id)&&l.status==='planned'&&l.date+'T'+l.start>=from&&l.date+'T'+l.start<=to))items.push({id:l.id+s.id,name:s.name,title:'Урок в ближайшие 24 часа',text:`Здравствуйте, ${s.name}! Напоминаю о занятии ${formatDateRu(l.date,{day:'numeric',month:'long',year:'numeric'})} с ${l.start} до ${endTime(l)} по Москве. Длительность: ${l.minutes} мин.${s.meeting?'\nВстреча: '+s.meeting:''}`});
 const due=statement(current,s.id,today.slice(0,7)).due;
 if(due>0)items.push({id:'due'+s.id,name:s.name,title:'Есть неоплаченные занятия',text:`Здравствуйте, ${s.name}! По учтённым занятиям и оплатам на ${today} осталось к оплате ${money(due)}. Если вы уже оплатили, пожалуйста, сообщите дату и сумму, чтобы я проверил учёт.`});
 return items;
 });
 async function copy(text:string){try{await navigator.clipboard.writeText(text);toast.success('Текст скопирован. Отправьте его ученику в привычном мессенджере.')}catch{toast.error('Не удалось скопировать. Выделите текст вручную.')}}
 return <section><h2>Напоминания ученикам</h2><p className="fineprint">Готовые тексты для ручной отправки. Автоматическая доставка в мессенджеры и email пока не подключена. Копирование не отправляет сообщение.</p><div className="forecast-grid">{cards.map(c=><article className="panel forecast-card" key={c.id}><b>{c.name}</b><span>{c.title}</span><p style={{whiteSpace:'pre-wrap',overflowWrap:'anywhere'}}>{c.text}</p><button className="secondary" onClick={()=>copy(c.text)}>Копировать сообщение</button></article>)}</div>{!cards.length&&<div className="panel empty-message">Нет предстоящих уроков в ближайшие 24 часа и задолженностей по внесённым данным.</div>}</section>;
}
