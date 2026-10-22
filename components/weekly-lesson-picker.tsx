'use client';
import {TimeField} from '@/components/form-pickers';

import {Checkbox} from '@/components/ui/checkbox';

type Repeat='once'|'weekly';
type Props={date:string;start:string;repeat:Repeat;times:Record<string,string>;onRepeatChange:(value:Repeat)=>void;onTimesChange:(value:Record<string,string>)=>void;onStartChange:(value:string)=>void};
const weekdays=['Понедельник','Вторник','Среда','Четверг','Пятница','Суббота','Воскресенье'];

export default function WeeklyLessonPicker({date,start,repeat,times,onRepeatChange,onTimesChange,onStartChange}:Props){
 const selected=Object.keys(times).map(Number).filter(day=>day>=0&&day<7).sort((a,b)=>a-b);
 function changeRepeat(value:Repeat){if(value==='weekly'&&!selected.length){const day=(new Date(date+'T12:00:00').getDay()+6)%7;onTimesChange({[day]:start})}onRepeatChange(value)}
 function toggleDay(day:number,checked:boolean){const next={...times};if(checked)next[day]=start;else delete next[day];onTimesChange(next)}
 function changeAllTimes(value:string){onStartChange(value);onTimesChange(Object.fromEntries(selected.map(day=>[day,value])))}

 return <fieldset className="lesson-weekly-picker"><legend>Расписание</legend><label className="lesson-weekday-chip lesson-weekly-toggle"><Checkbox checked={repeat==='weekly'} onCheckedChange={checked=>changeRepeat(checked===true?'weekly':'once')}/><span>Еженедельно</span></label>
  {repeat!=='once'&&<div className="lesson-weekly-content"><p className="fineprint">Выберите дни занятий. Расписание начнётся с указанной выше даты.</p><div className="lesson-weekday-grid">{weekdays.map((name,day)=><label key={name} className={`lesson-weekday-chip${times[day]!==undefined?' selected':''}`}><Checkbox checked={times[day]!==undefined} onCheckedChange={checked=>toggleDay(day,checked===true)}/><span>{name}</span></label>)}</div>
   {!!selected.length&&<><div className="lesson-weekly-settings"><label>Время для всех<TimeField value={start} onChange={event=>changeAllTimes(event.target.value)}/></label></div><div className="lesson-day-times">{selected.map(day=><label key={day}><span>{weekdays[day]}</span><TimeField aria-label={`Время занятия: ${weekdays[day]}`} required value={times[day]} onChange={event=>onTimesChange({...times,[day]:event.target.value})}/></label>)}</div><p className="lesson-weekly-total">Занятия будут появляться каждую неделю, пока вы не остановите повтор.</p></>}
   {!selected.length&&<p className="lesson-weekly-error">Выберите хотя бы один день недели.</p>}
  </div>}
 </fieldset>
}
