'use client';
import {useState} from 'react';
import {DateField,TimeField} from '@/components/form-pickers';
import {Lesson, Student, dayKey, endTime, moscowNow} from '@/lib/model';

type Outcome='done'|'missed_paid'|'absent_free'|'cancelled'|'rescheduled';
const outcomes:{id:Outcome;title:string;description:string}[]=[
  {id:'done',title:'Проведено',description:'Ученик был на занятии'},
  {id:'missed_paid',title:'Неявка с оплатой',description:'Занятие оплачивается по договорённости'},
  {id:'absent_free',title:'Неявка без оплаты',description:'Начисления за занятие не будет'},
  {id:'cancelled',title:'Отменено',description:'Занятие не состоялось'},
  {id:'rescheduled',title:'Перенесено',description:'Выберите новую дату и время'},
];
const marks=['Было сложно','Есть трудности','Нормально','Хорошо','Отлично'];
export default function LessonCompletion({lesson,student,saving,onSave,onCancel}:{lesson:Lesson;student:Student;saving:boolean;onSave:(result:{outcome:Outcome;patch:Partial<Lesson>;paymentAmount?:number;newDate?:string;newStart?:string})=>Promise<void>;onCancel:()=>void}){
 const [outcome,setOutcome]=useState<Outcome>('done');
 const [details,setDetails]=useState(false);
 const [rating,setRating]=useState<number|undefined>(lesson.rating);
 const [progress,setProgress]=useState<number|undefined>(lesson.progress);
 const [homework,setHomework]=useState(lesson.homework||'');
 const [summary,setSummary]=useState(lesson.summary||'');
 const [shareProgress,setShareProgress]=useState(lesson.shareProgress??true);
 const [shareSummary,setShareSummary]=useState(lesson.shareSummary??true);
 const [receivedPayment,setReceivedPayment]=useState(false);
 const [paymentAmount,setPaymentAmount]=useState('');
 const [newDate,setNewDate]=useState('');
 const [newStart,setNewStart]=useState(lesson.start);
 async function submit(event:React.FormEvent){event.preventDefault();await onSave({outcome,patch:outcome==='done'?{homework:homework.trim(),rating:details?rating:undefined,progress:details?progress:undefined,summary:details?summary.trim():'',shareProgress:details&&!!shareProgress&&(rating!==undefined||progress!==undefined),shareSummary:details&&!!shareSummary&&!!summary.trim()}: {},paymentAmount:outcome==='done'&&receivedPayment?Number(paymentAmount):undefined,newDate:outcome==='rescheduled'?newDate:undefined,newStart:outcome==='rescheduled'?newStart:undefined})}
 return <form className="edit-form completion-form" onSubmit={submit}>
  <div className="completion-scroll">
  <p className="completion-intro"><strong>{student.name}</strong> · {new Date(lesson.date+'T12:00').toLocaleDateString('ru-RU',{day:'numeric',month:'long'})} · {lesson.start}–{endTime(lesson)}</p>
  {!details?<>
   <fieldset className="completion-outcomes"><legend>Что произошло с занятием?</legend><div>{outcomes.map(item=><label key={item.id} className={outcome===item.id?'selected':''}><input type="radio" name="lesson-outcome" value={item.id} checked={outcome===item.id} onChange={()=>setOutcome(item.id)}/><span><strong>{item.title}</strong><small>{item.description}</small></span></label>)}</div></fieldset>
   {outcome==='done'&&<><label>Домашнее задание · необязательно<textarea maxLength={4000} value={homework} onChange={e=>setHomework(e.target.value)} placeholder="Что сделать к следующему занятию"/></label><label className="check-label"><input type="checkbox" checked={receivedPayment} onChange={e=>setReceivedPayment(e.target.checked)}/>Получили оплату сейчас?</label>{receivedPayment&&<label>Полученная сумма, ₽<input type="number" required min="0.01" max="12000000" step="0.01" value={paymentAmount} onChange={e=>setPaymentAmount(e.target.value)} placeholder="Фактически полученная сумма"/></label>}</>}
   {outcome==='rescheduled'&&<div className="form-row"><label>Новая дата<DateField required min={dayKey(moscowNow())} value={newDate} onChange={e=>setNewDate(e.target.value)}/></label><label>Время начала<TimeField required value={newStart} onChange={e=>setNewStart(e.target.value)}/></label></div>}
  </>:<>
   <div className="completion-details-head"><span>Необязательный шаг</span><h3>Как прошло занятие?</h3><p>Оценка и итог будут видны ученику, если оставить переключатели включёнными.</p></div>
   <fieldset className="completion-rating"><legend>Как ученик справился?</legend><div role="group" aria-label="Оценка занятия от 1 до 5">{marks.map((label,index)=><button key={label} type="button" className={rating===index+1?'selected':''} aria-label={`${index+1} из 5: ${label}`} aria-pressed={rating===index+1} onClick={()=>setRating(rating===index+1?undefined:index+1)}><strong>{index+1}</strong><small>{label}</small></button>)}</div></fieldset>
   <label>Прогресс по теме: {progress===undefined?'не задан':`${progress}%`}<input type="range" min="0" max="100" step="5" value={progress??0} onChange={e=>setProgress(Number(e.target.value))}/></label>{progress!==undefined&&<button type="button" className="text-button" onClick={()=>setProgress(undefined)}>Убрать прогресс</button>}
   <label>Короткий итог<textarea maxLength={1000} value={summary} onChange={e=>setSummary(e.target.value)} placeholder="Что получилось и что стоит повторить"/></label>
   <label className="lesson-summary-share"><input type="checkbox" checked={shareProgress} disabled={rating===undefined&&progress===undefined} onChange={e=>setShareProgress(e.target.checked)}/><span>Показать оценку и прогресс ученику</span></label>
   <label className="lesson-summary-share"><input type="checkbox" checked={shareSummary} disabled={!summary.trim()} onChange={e=>setShareSummary(e.target.checked)}/><span>Показать итог ученику</span></label>
  </>}
  </div>
  <div className="form-actions completion-actions"><button type="button" className="secondary" onClick={details?()=>setDetails(false):onCancel}>{details?'Назад':'Закрыть'}</button>{!details&&outcome==='done'?<button type="button" className="secondary" disabled={receivedPayment&&(!paymentAmount||Number(paymentAmount)<=0)} onClick={()=>setDetails(true)}>Оценить занятие и ученика</button>:<span className="completion-footer-spacer" aria-hidden="true"/>}<button type="submit" className="primary" disabled={saving}>{saving?'Сохраняем…':'Сохранить результат'}</button></div>
 </form>;
}
