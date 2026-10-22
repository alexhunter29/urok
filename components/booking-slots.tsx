'use client';
import {DateField,TimeField} from '@/components/form-pickers';
import {useState} from 'react';
import {CalendarDays,Check,ChevronRight,Clock3,Link2,Plus,Users} from 'lucide-react';
import {Data,Lesson,Slot,dayKey,endTime,moscowNow,slotAvailable} from '@/lib/model';
import DurationInput from '@/components/duration-input';
import {Dialog,DialogContent,DialogTitle,DialogDescription} from '@/components/ui/dialog';
import {AlertDialog,AlertDialogContent,AlertDialogTitle,AlertDialogDescription,AlertDialogFooter,AlertDialogCancel,AlertDialogAction} from '@/components/ui/alert-dialog';

const dateLabel=(date:string)=>new Date(date+'T12:00:00').toLocaleDateString('ru-RU',{day:'numeric',month:'long',weekday:'short'});
const statusLabel={planned:'Запланировано',done:'Проведено',cancelled:'Отменено',rescheduled:'Перенесено',missed_paid:'Неявка · к оплате'};
const weekdays=['Пн','Вт','Ср','Чт','Пт','Сб','Вс'];
type SeriesDraft={from:string;to:string;start:string;end:string;minutes:number;weekdays:number[]};
const timeMinute=(time:string)=>Number(time.slice(0,2))*60+Number(time.slice(3));
const minuteTime=(value:number)=>`${String(Math.floor(value/60)).padStart(2,'0')}:${String(value%60).padStart(2,'0')}`;
function previewSeries(data:Data, draft:SeriesDraft, now:Date){
 const days=(Date.parse(draft.to)-Date.parse(draft.from))/86400000;
 if(!Number.isInteger(days)||days<0||days>30)return {slots:[] as Slot[],skipped:0,error:'Выберите период от 1 до 31 дня.'};
 if(!draft.weekdays.length)return {slots:[] as Slot[],skipped:0,error:'Выберите хотя бы один день недели.'};
 const start=timeMinute(draft.start),end=timeMinute(draft.end);
 if(!Number.isInteger(draft.minutes)||draft.minutes<5||draft.minutes>720||!Number.isFinite(start)||!Number.isFinite(end)||end>1440||end<=start||end-start<draft.minutes)return {slots:[] as Slot[],skipped:0,error:'Проверьте время: промежуток должен вместить хотя бы одно занятие.'};
 const slots:Slot[]=[],existing=data.slots||[];
 let skipped=0;
 for(let offset=0;offset<=days;offset++){
  const date=new Date(draft.from+'T12:00:00');date.setDate(date.getDate()+offset);
  if(!draft.weekdays.includes((date.getDay()+6)%7))continue;
  const dateString=dayKey(date);
  for(let minute=start;minute+draft.minutes<=end;minute+=draft.minutes){
   const slot:Slot={id:'',date:dateString,start:minuteTime(minute),minutes:draft.minutes};
   const overlaps=existing.some(item=>item.date===dateString&&timeMinute(item.start)<minute+draft.minutes&&minute<timeMinute(item.start)+item.minutes);
   if(overlaps||!slotAvailable(data,slot,now))skipped++;else slots.push(slot);
  }
 }
 return {slots,skipped,error:''};
}

export default function BookingSlots({data,save,saving,onLesson,onHolidays}:{data:Data;save:(d:Data)=>Promise<boolean>;saving:boolean;onLesson:(lesson:Lesson)=>void;onHolidays:()=>void}){
 const [draft,setDraft]=useState<Slot|null>(null),[series,setSeries]=useState<SeriesDraft|null>(null),[multipleDays,setMultipleDays]=useState(false),[remove,setRemove]=useState(false),[filter,setFilter]=useState<'available'|'hidden'>('available');
 const now=moscowNow(),today=dayKey(now);
 const slots=(data.slots||[]).slice().sort((a,b)=>(a.date+a.start).localeCompare(b.date+b.start));
 const available=slots.filter(slot=>slotAvailable(data,slot,now));
 const hidden=slots.filter(slot=>!slotAvailable(data,slot,now));
 const shown=filter==='available'?available:hidden;
 const bookings=data.lessons.filter(lesson=>lesson.bookingId).sort((a,b)=>(b.date+b.start).localeCompare(a.date+a.start));
 const upcomingBookings=bookings.filter(lesson=>lesson.status==='planned'&&lesson.date>=today).length;
 const newSeries=()=>{const current=moscowNow(),date=new Date(current);if(current.getHours()>=22)date.setDate(date.getDate()+1);const startHour=current.getHours()>=22?10:Math.max(10,current.getHours()+1),selected=dayKey(date);setMultipleDays(false);setSeries({from:selected,to:selected,start:minuteTime(startHour*60),end:minuteTime((startHour+1)*60),minutes:60,weekdays:[0,1,2,3,4,5,6]})};
 const seriesPreview=series?previewSeries(data,series,now):null;
 return <div className="booking-page">
  <div className="booking-summary">
   <div className="booking-summary-card"><span className="booking-summary-icon blue"><Clock3 size={19}/></span><div><strong>{available.length}</strong><span>Окон для записи</span></div></div>
   <div className="booking-summary-card"><span className="booking-summary-icon green"><CalendarDays size={19}/></span><div><strong>{upcomingBookings}</strong><span>Предстоящих записей</span></div></div>
   <div className="booking-summary-card"><span className="booking-summary-icon violet"><Users size={19}/></span><div><strong>{data.students.filter(student=>!student.archived).length}</strong><span>Учеников с доступом</span></div></div>
  </div>

  <div className="booking-layout">
   <section className="booking-panel booking-slots-panel">
    <div className="booking-panel-head"><div><span className="booking-eyebrow">ДОСТУПНОСТЬ</span><h2>Свободные окна</h2><p>Время, которое ученики могут выбрать на своей персональной странице.</p></div><div className="booking-head-actions"><button type="button" className="secondary" onClick={onHolidays}>Каникулы</button><button type="button" className="primary" onClick={newSeries}><Plus size={17}/>Добавить окно</button></div></div>
    <div className="booking-tabs" role="tablist" aria-label="Окна для записи"><button role="tab" aria-selected={filter==='available'} className={filter==='available'?'active':''} onClick={()=>setFilter('available')}>Доступные <span>{available.length}</span></button><button role="tab" aria-selected={filter==='hidden'} className={filter==='hidden'?'active':''} onClick={()=>setFilter('hidden')}>Скрытые <span>{hidden.length}</span></button></div>
    {shown.length?<div className="booking-slot-list">{shown.map(slot=>{
     const past=slot.date+slot.start<today+`${String(now.getHours()).padStart(2,'0')}:${String(now.getMinutes()).padStart(2,'0')}`;
     return <button className="booking-slot-row" key={slot.id} onClick={()=>setDraft({...slot})}><span className="booking-date"><strong>{new Date(slot.date+'T12:00:00').getDate()}</strong><small>{new Date(slot.date+'T12:00:00').toLocaleDateString('ru-RU',{month:'short'})}</small></span><span className="booking-slot-main"><strong>{slot.start}–{endTime({...slot,status:'planned'})}</strong><small>{dateLabel(slot.date)} · {slot.minutes} мин</small></span><span className={`booking-state ${filter==='available'?'open':'closed'}`}>{filter==='available'?<><Check size={14}/>Доступно</>:past?'Время прошло':'Занято'}</span><ChevronRight className="booking-row-arrow" size={18}/></button>
    })}</div>:<div className="booking-empty"><span><CalendarDays size={25}/></span><strong>{filter==='available'?'Пока нет свободных окон':'Скрытых окон нет'}</strong><p>{filter==='available'?'Добавьте дату и время, чтобы ученики могли записаться по своей ссылке.':'Занятые и прошедшие окна появятся здесь.'}</p>{filter==='available'&&<button className="secondary" onClick={newSeries}><Plus size={16}/>Добавить окно</button>}</div>}
    <div className="booking-panel-foot"><Link2 size={17}/><span>Окна видны ученикам по персональной ссылке без регистрации. Стоимость берётся из карточки ученика.</span></div>
   </section>

   <section className="booking-panel booking-records-panel"><div className="booking-panel-head"><div><span className="booking-eyebrow">ИСТОРИЯ ЗАПИСЕЙ</span><h2>Записи учеников <span className="booking-count">{bookings.length}</span></h2><p>Занятия, созданные учениками через свободные окна.</p></div></div>
    {bookings.length?<div className="booking-record-list">{bookings.map(lesson=>{const student=data.students.find(item=>item.id===lesson.studentId);return <button type="button" className="booking-record" key={lesson.id} onClick={()=>onLesson(lesson)}><span className={`booking-record-icon ${lesson.status}`}><CalendarDays size={18}/></span><span className="booking-record-copy"><strong>{student?.name||'Ученик'}</strong><small>{dateLabel(lesson.date)} · {lesson.start}–{endTime(lesson)}</small></span><span className={`booking-record-status ${lesson.status}`}>{statusLabel[lesson.status]}</span></button>})}</div>:<div className="booking-empty booking-records-empty"><span><Users size={25}/></span><strong>Записей пока нет</strong><p>Когда ученик выберет свободное окно, занятие появится здесь и в расписании.</p></div>}
    <div className="booking-panel-foot"><Clock3 size={17}/><span>Перенести или отменить запись можно в карточке занятия. При отмене окно не откроется повторно.</span></div>
   </section>
  </div>

  <Dialog open={!!draft} onOpenChange={value=>!value&&setDraft(null)}><DialogContent><DialogTitle>Изменить свободное окно</DialogTitle><DialogDescription>Время по Москве. Ученикам видны только свободные будущие окна.</DialogDescription>{draft&&<form className="edit-form" onSubmit={async event=>{event.preventDefault();if(await save({...data,slots:[...(data.slots||[]).filter(slot=>slot.id!==draft.id),draft]}))setDraft(null)}}><div className="form-row"><label>Дата<DateField required min={today} value={draft.date} onChange={event=>setDraft({...draft,date:event.target.value})}/></label><label>Начало<TimeField required value={draft.start} onChange={event=>setDraft({...draft,start:event.target.value})}/></label></div><DurationInput key={draft.id} label="Длительность" minutes={draft.minutes} onChange={minutes=>setDraft({...draft,minutes})}/><div className="form-actions"><button className="primary" disabled={saving}>Сохранить</button>{data.slots?.some(slot=>slot.id===draft.id)&&<button className="secondary danger" type="button" disabled={saving} onClick={()=>setRemove(true)}>Удалить окно</button>}</div></form>}</DialogContent></Dialog>
  <Dialog open={!!series} onOpenChange={value=>!value&&setSeries(null)}><DialogContent className="booking-series-dialog"><DialogTitle>Добавить свободное окно</DialogTitle><DialogDescription>Выберите один день или несколько, а затем задайте промежуток времени и длительность занятия. Время по Москве.</DialogDescription>{series&&<form className="edit-form" onSubmit={async event=>{event.preventDefault();if(!seriesPreview?.slots.length||seriesPreview.error)return;const additions=seriesPreview.slots.map(slot=>({...slot,id:crypto.randomUUID()}));if(await save({...data,slots:[...(data.slots||[]),...additions]}))setSeries(null)}}>
   <div className="booking-series-mode" role="group" aria-label="Период для свободных окон"><button type="button" className={!multipleDays?'active':''} aria-pressed={!multipleDays} onClick={()=>{setMultipleDays(false);setSeries({...series,to:series.from,weekdays:[0,1,2,3,4,5,6]})}}>Один день</button><button type="button" className={multipleDays?'active':''} aria-pressed={multipleDays} onClick={()=>setMultipleDays(true)}>Несколько дней</button></div>
   <div className={'form-row booking-series-dates'+(!multipleDays?' single':'')}><label>{multipleDays?'С даты':'Дата'}<DateField required min={today} value={series.from} onChange={event=>setSeries({...series,from:event.target.value,to:multipleDays&&series.to>=event.target.value?series.to:event.target.value})}/></label>{multipleDays&&<label>По дату включительно<DateField required min={series.from} value={series.to} onChange={event=>setSeries({...series,to:event.target.value})}/></label>}</div>
   {multipleDays&&<div className="booking-series-weekdays"><span>Дни недели</span><div>{weekdays.map((label,index)=><label key={label} className={series.weekdays.includes(index)?'selected':''}><input type="checkbox" checked={series.weekdays.includes(index)} onChange={event=>setSeries({...series,weekdays:event.target.checked?[...series.weekdays,index]:series.weekdays.filter(day=>day!==index)})}/>{label}</label>)}</div></div>}
   <div className="form-row"><label>Начало промежутка<TimeField required value={series.start} onChange={event=>setSeries({...series,start:event.target.value})}/></label><label>Конец промежутка<TimeField required value={series.end} onChange={event=>setSeries({...series,end:event.target.value})}/></label></div>
   <DurationInput key="booking-series-duration" label="Длительность одного занятия" minutes={series.minutes} onChange={minutes=>setSeries({...series,minutes})}/>
   <p className="booking-series-preview" role="status">{seriesPreview?.error||`${seriesPreview?.slots.length||0} окон будет добавлено${seriesPreview?.skipped?` · ${seriesPreview.skipped} пропущено (занято или прошло)`:''}.`}</p>
   <div className="form-actions"><button className="primary" disabled={saving||!!seriesPreview?.error||!seriesPreview?.slots.length}>Добавить окна</button><button type="button" className="secondary" onClick={()=>setSeries(null)}>Отмена</button></div>
  </form>}</DialogContent></Dialog>
  <AlertDialog open={remove} onOpenChange={setRemove}><AlertDialogContent><AlertDialogTitle>Удалить свободное окно?</AlertDialogTitle><AlertDialogDescription>Ученики больше не смогут выбрать это время. Уже созданные занятия сохранятся.</AlertDialogDescription><AlertDialogFooter><AlertDialogCancel>Оставить</AlertDialogCancel><AlertDialogAction disabled={saving} onClick={async()=>{if(await save({...data,slots:(data.slots||[]).filter(slot=>slot.id!==draft?.id)})){setRemove(false);setDraft(null)}}}>Удалить</AlertDialogAction></AlertDialogFooter></AlertDialogContent></AlertDialog></div>;
}
