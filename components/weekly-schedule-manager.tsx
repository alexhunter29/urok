'use client';
import {DateField,TimeField} from '@/components/form-pickers';

import {useState} from 'react';
import {Checkbox} from '@/components/ui/checkbox';
import {Data,WeeklyRule,dayKey,moscowNow,editWeeklySchedule,removeWeeklySchedule} from '@/lib/model';
import {Trash2} from 'lucide-react';
import {toast} from 'sonner';

const weekdays=['Понедельник','Вторник','Среда','Четверг','Пятница','Суббота','Воскресенье'];
const initialDate=(rule:WeeklyRule)=>{const today=dayKey(moscowNow());return rule.startDate>today?rule.startDate:today};

export default function WeeklyScheduleManager({rule,data,save,saving,onClose}:{rule:WeeklyRule;data:Data;save:(data:Data)=>Promise<boolean>;saving:boolean;onClose:()=>void}){
 const [times,setTimes]=useState<Record<string,string>>({...rule.times});
 const [fromDate,setFromDate]=useState(initialDate(rule));
 const [minutes,setMinutes]=useState(rule.lesson.minutes);
 const [rate,setRate]=useState(rule.lesson.rate);
 const [confirmDelete,setConfirmDelete]=useState(false);
 const members=(rule.lesson.participantIds||[rule.lesson.studentId]).map(id=>data.students.find(s=>s.id===id)?.name).filter(Boolean).join(', ');
 const selected=Object.keys(times).map(Number).sort((a,b)=>a-b);
 function toggle(day:number,checked:boolean){const next={...times};if(checked)next[day]=rule.times[day]||'10:00';else delete next[day];setTimes(next)}
 async function update(event:React.FormEvent){event.preventDefault();try{const next=editWeeklySchedule(data,rule.id,fromDate,times,minutes,rate);if(await save(next)){toast.success('Будущие еженедельные занятия обновлены');onClose()}}catch(error){toast.error(error instanceof Error?error.message:'Не удалось изменить расписание')}}
 async function remove(){try{if(await save(removeWeeklySchedule(data,rule.id))){toast.success('Запланированные занятия удалены');onClose()}}catch(error){toast.error(error instanceof Error?error.message:'Не удалось удалить расписание')}}
 return <form className="edit-form weekly-manager" onSubmit={update}>
  <p className="fineprint">{members}{rule.lesson.groupId?' · Групповое занятие':''}. Изменения затронут запланированные занятия; проведённые занятия и начисления останутся в истории.</p>
  <label>Изменить с даты<DateField required min={initialDate(rule)} max={rule.untilDate} value={fromDate} onChange={event=>setFromDate(event.target.value)}/></label>
  <fieldset className="lesson-weekly-picker"><legend>Дни и время занятий</legend><div className="lesson-weekday-grid">{weekdays.map((name,day)=><label key={name} className={`lesson-weekday-chip${times[day]!==undefined?' selected':''}`}><Checkbox checked={times[day]!==undefined} onCheckedChange={checked=>toggle(day,checked===true)}/><span>{name}</span></label>)}</div>{!selected.length&&<p className="lesson-weekly-error">Выберите хотя бы один день недели.</p>}{!!selected.length&&<div className="lesson-day-times">{selected.map(day=><label key={day}><span>{weekdays[day]}</span><TimeField required aria-label={`Время занятия: ${weekdays[day]}`} value={times[day]} onChange={event=>setTimes({...times,[day]:event.target.value})}/></label>)}</div>}</fieldset>
  <div className="form-row"><label>Длительность, мин<input type="number" required min="5" max="720" value={minutes} onChange={event=>setMinutes(Number(event.target.value))}/></label><label>Тариф {rule.lesson.groupId?'за участника ':''}₽<input type="number" required min="0" max="1000000" step="0.01" value={rate} onChange={event=>setRate(Number(event.target.value))}/></label></div>
  <div className="form-actions"><button type="button" className="secondary" onClick={onClose}>Закрыть</button><button type="submit" className="primary" disabled={saving||!selected.length}>Сохранить будущие занятия</button></div>
  <div className="weekly-manager-delete">{confirmDelete?<div role="alert"><p>Удалить все запланированные занятия этого еженедельного расписания? Проведённые занятия и начисления сохранятся.</p><div className="form-actions"><button type="button" className="secondary" onClick={()=>setConfirmDelete(false)}>Оставить</button><button type="button" className="secondary danger" disabled={saving} onClick={remove}>Да, удалить все запланированные</button></div></div>:<button type="button" className="secondary danger" onClick={()=>setConfirmDelete(true)}><Trash2 size={16}/>Удалить еженедельное расписание</button>}</div>
 </form>
}
