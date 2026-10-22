'use client';
import {useEffect, useState} from 'react';
import {ArrowLeft, ArrowRight, BadgeCheck, CircleDollarSign, CalendarDays, Plus, Users} from 'lucide-react';
import {Data, Lesson, Student, attends, dayKey, endTime, monthGrid, moscowNow, lessonFunding, money} from '@/lib/model';
import {scheduleLessonPhase} from '@/lib/schedule-layout';
import {upcomingProfileLessons} from '@/lib/profile-actions';
import LessonActions, {type ProfileLessonActions} from '@/components/profile-lesson-actions';

type Props = ProfileLessonActions & {data:Data;student:Student;month:string;onMonthChange:(month:string)=>void;onScheduleDate:(date:string)=>void};
const dayTitle=(key:string)=>new Date(key+'T12:00:00').toLocaleDateString('ru-RU',{weekday:'long',day:'numeric',month:'long'});
export default function StudentSchedule({data,student,month,onMonthChange,onScheduleDate,...actions}:Props){
  const [clock,setClock]=useState(moscowNow);
  useEffect(()=>{const timer=window.setInterval(()=>setClock(moscowNow()),15000);return ()=>window.clearInterval(timer)},[]);
  const today=dayKey(clock),nowKey=today+'T'+clock.toTimeString().slice(0,5);
  const [selectedKey,setSelectedKey]=useState(today);
  const selectedDay=selectedKey.startsWith(month)?selectedKey:month+'-01';
  const visibleMonth=new Date(month+'-01T12:00:00');
  const lessons=data.lessons.filter(lesson=>attends(lesson,student.id)&&lesson.status!=='cancelled'&&lesson.status!=='rescheduled').sort((a,b)=>(a.date+a.start).localeCompare(b.date+b.start));
  const selectedLessons=lessons.filter(lesson=>lesson.date===selectedDay);
  const nextLessons=upcomingProfileLessons(lessons,nowKey);
  const nearest=nextLessons[0];
  const funding=lessonFunding(data,student.id);
  const fundingLabel=(lesson:Lesson)=>{if(lesson.status!=='planned')return 'Расчёт — в разделе «Оплата и абонементы»';const item=funding.get(lesson.id);return item?.kind==='package'?`Оплачено по пакету «${item.packageName}»`:item?.kind==='advance'?'Оплачено авансом':item?.kind==='partial'?`Частично оплачено: ${money(item.covered/100)} из ${money(item.cost/100)}`:'Не покрыто оплатой'};
  const phaseLabel=(lesson:Lesson)=>({current:'Идёт сейчас',elapsed:'Время прошло · не завершено',planned:'Запланировано',done:'Проведено',missed_paid:'Неявка · к оплате'}[scheduleLessonPhase(lesson,nowKey)]||'Запланировано');
  const lessonName=(lesson:Lesson)=>lesson.groupId?`Группа «${data.groups?.find(group=>group.id===lesson.groupId)?.name||'Групповое занятие'}»`:'Индивидуальное занятие';
  function changeMonth(delta:number){const date=new Date(visibleMonth);date.setMonth(date.getMonth()+delta);const key=dayKey(date);onMonthChange(key.slice(0,7));setSelectedKey(key)}
  return <>
    <section className="panel profile-next-lesson" aria-label="Ближайшее занятие">
      <div className="student-section-heading"><div><span className="sv-eyebrow">{nearest&&scheduleLessonPhase(nearest,nowKey)==='current'?'Занятие сейчас':'Ближайшее занятие'}</span><h2>{nearest?dayTitle(nearest.date):'Нет предстоящих занятий'}</h2></div>{!nearest&&<button type="button" className="primary" onClick={()=>onScheduleDate(today)}><Plus size={16}/>Добавить занятие</button>}</div>
      {nearest&&<><button type="button" className="profile-lesson-open" onClick={()=>actions.onOpenLesson(nearest)}><strong>{nearest.start}–{endTime(nearest)}</strong><span>{lessonName(nearest)} · {nearest.minutes} мин · {phaseLabel(nearest)}</span><small>{fundingLabel(nearest)}</small></button><LessonActions lesson={nearest} {...actions}/>{nearest.note&&<p className="profile-note-preview">Личная заметка: {nearest.note}</p>}</>}
      {nextLessons.length>1&&<div className="profile-following-lessons"><span>Затем</span>{nextLessons.slice(1).map(lesson=><button type="button" key={lesson.id} onClick={()=>{onMonthChange(lesson.date.slice(0,7));setSelectedKey(lesson.date)}}>{dayTitle(lesson.date)} · {lesson.start}</button>)}</div>}
    </section>
    <section className="panel student-schedule-panel" aria-label="Расписание занятий ученика">
      <div className="student-section-heading student-schedule-heading"><div><h2>Расписание занятий</h2><p className="muted">Календарь, история и итоги — за один выбранный месяц</p></div><div className="student-schedule-nav"><button type="button" className="secondary" onClick={()=>{onMonthChange(today.slice(0,7));setSelectedKey(today)}}>Сегодня</button><button type="button" className="icon-btn" aria-label="Предыдущий месяц" onClick={()=>changeMonth(-1)}><ArrowLeft size={16}/></button><strong>{visibleMonth.toLocaleDateString('ru-RU',{month:'long',year:'numeric'})}</strong><button type="button" className="icon-btn" aria-label="Следующий месяц" onClick={()=>changeMonth(1)}><ArrowRight size={16}/></button></div></div>
<div className="student-schedule-layout"><div className="student-schedule-calendar"><div className="student-schedule-weekdays">{['Пн','Вт','Ср','Чт','Пт','Сб','Вс'].map(day=><span key={day}>{day}</span>)}</div><div className="student-schedule-grid">{monthGrid(visibleMonth).map(date=>{const key=dayKey(date),events=lessons.filter(lesson=>lesson.date===key);return <button type="button" key={key} aria-label={`${dayTitle(key)}: занятий ${events.length}`} aria-pressed={selectedDay===key} className={`student-schedule-day${key.slice(0,7)!==month?' outside':''}${key===today?' today':''}${selectedDay===key?' selected':''}`} onClick={()=>{onMonthChange(key.slice(0,7));setSelectedKey(key)}}><span className="student-schedule-day-number">{date.getDate()}</span>{events.slice(0,2).map(lesson=><span className={`student-schedule-event${lesson.groupId?' group':''}${funding.get(lesson.id)?.kind==='partial'?' partial':funding.has(lesson.id)?' prepaid':''}`} key={lesson.id} title={fundingLabel(lesson)}>{lesson.groupId&&<Users size={11}/>} {lesson.start}{funding.get(lesson.id)?.kind==='partial'?<CircleDollarSign size={12} aria-label={fundingLabel(lesson)}/>:funding.has(lesson.id)&&<BadgeCheck size={12} aria-label={fundingLabel(lesson)}/>}</span>)}{events.length>2&&<small>Ещё {events.length-2}</small>}</button>})}</div></div>
      <div className="student-schedule-agenda"><h3>{dayTitle(selectedDay)}</h3><button type="button" className="secondary student-schedule-add" onClick={()=>onScheduleDate(selectedDay)}><Plus size={16}/>Запланировать занятие</button><div className="profile-day-lesson-list">{selectedLessons.map(lesson=><article key={lesson.id} className="profile-day-lesson"><button type="button" className="profile-lesson-open" onClick={()=>actions.onOpenLesson(lesson)}><strong><CalendarDays size={15}/> {lesson.start}–{endTime(lesson)}</strong><span>{lessonName(lesson)} · {phaseLabel(lesson)}</span><small>{fundingLabel(lesson)}</small></button><LessonActions lesson={lesson} {...actions}/>{lesson.note&&<p className="profile-note-preview">Личная заметка: {lesson.note}</p>}</article>)}</div>{!selectedLessons.length&&<p className="student-schedule-empty">На этот день занятий нет.</p>}</div></div>
    </section>
  </>;
}
