'use client';
import {Fragment, useEffect, useRef, useState} from 'react';

import {ArrowRightLeft, CalendarDays, Check, ChevronLeft, ChevronRight, Clock3, ExternalLink, Plus, UserX, Users} from 'lucide-react';
import {Select, SelectContent, SelectItem, SelectTrigger, SelectValue} from '@/components/ui/select';
import {Tabs, TabsList, TabsTrigger} from '@/components/ui/tabs';
import WeeklyColumnSchedule from '@/components/weekly-column-schedule';
import {minuteLabel, timeMinutes} from '@/lib/schedule-layout';
import {Data, Lesson, Student, attends, dayKey, endTime, formatDateRu, monthGrid, moscowNow} from '@/lib/model';

type Props = {
  data: Data;
  anchor: Date;
  onAnchorChange: (date: Date) => void;
  filter: string;
  onFilterChange: (studentId: string) => void;
  mode: string;
  onModeChange: (mode: string) => void;
  weekLessons: Lesson[];
  onOpenLesson: (lesson?: Lesson, date?: string) => void;
  onOpenStudent: (student: Student) => void;
  onMarkDone: (lesson: Lesson) => void;
  saving: boolean;
};

const shortDate = (date: Date) => date.toLocaleDateString('ru-RU', {day: 'numeric', month: 'long'});
const studentName = (name: string) => name.replace(/^Демо\s*·\s*/, '');
const initials = (name: string) => studentName(name).split(' ').slice(0, 2).map(part => part[0]).join('');
const pluralLessons = (count: number) => `${count} ${count % 10 === 1 && count % 100 !== 11 ? 'занятие' : [2,3,4].includes(count % 10) && ![12,13,14].includes(count % 100) ? 'занятия' : 'занятий'}`;
const duration = (minutes: number) => `${Math.floor(minutes / 60)} ч ${minutes % 60} мин`;

export default function ScheduleView({data, anchor, onAnchorChange, filter, onFilterChange, mode, onModeChange, weekLessons, onOpenLesson, onOpenStudent, onMarkDone, saving}: Props) {
  const [clock, setClock] = useState(() => moscowNow());
  const [weekOffset, setWeekOffset] = useState(0);
  const dayStripRef = useRef<HTMLDivElement>(null);
  useEffect(() => { const timer = window.setInterval(() => setClock(moscowNow()), 15000); return () => window.clearInterval(timer); }, []);
  const today = dayKey(moscowNow());
  const monday = new Date(anchor);
  monday.setDate(monday.getDate() - (monday.getDay() + 6) % 7);
  const days = Array.from({length: 7}, (_, index) => {
    const date = new Date(monday);
    date.setDate(date.getDate() + index + (mode === 'week' ? weekOffset : 0));
    return date;
  });
  const selectedDay = dayKey(anchor);
  const addDate = mode === 'week' && (selectedDay < dayKey(days[0]) || selectedDay > dayKey(days[6])) ? dayKey(days[0]) : selectedDay;
  const visibleWeekLessons = data.lessons.filter(lesson => lesson.date >= dayKey(days[0]) && lesson.date <= dayKey(days[6]) && (lesson.status === 'planned' || lesson.status === 'done') && (filter === 'all' || attends(lesson, filter)));
  useEffect(() => {
    const strip = dayStripRef.current;
    if (!strip) return;
    const revealSelectedDay = () => {
      const selected = strip.querySelector<HTMLButtonElement>('.is-selected');
      if (selected) strip.scrollLeft = selected.offsetLeft - (strip.clientWidth - selected.offsetWidth) / 2;
    };
    revealSelectedDay();
    const observer = new ResizeObserver(revealSelectedDay);
    observer.observe(strip);
    return () => observer.disconnect();
  }, [selectedDay, mode]);
  const dayLessons = weekLessons.filter(lesson => lesson.date === selectedDay).sort((a,b) => a.start.localeCompare(b.start));
  const movedWeekLessons = data.lessons.filter(lesson => lesson.status === 'rescheduled' && lesson.date >= dayKey(days[0]) && lesson.date <= dayKey(days[6]) && (filter === 'all' || attends(lesson, filter)));
  const movedDayLessons = movedWeekLessons.filter(lesson => lesson.date === selectedDay).sort((a,b) => a.start.localeCompare(b.start));
  const missedWeekLessons = data.lessons.filter(lesson => lesson.status === 'missed_paid' && lesson.date >= dayKey(days[0]) && lesson.date <= dayKey(days[6]) && (filter === 'all' || attends(lesson, filter)));
  const missedDayLessons = missedWeekLessons.filter(lesson => lesson.date === selectedDay).sort((a,b) => a.start.localeCompare(b.start));
  const weekMinutes = weekLessons.reduce((sum, lesson) => sum + lesson.minutes, 0);
  const nowKey = dayKey(clock) + 'T' + clock.toTimeString().slice(0,5);
  const scheduled = data.lessons.filter(lesson => lesson.status === 'planned' && (filter === 'all' || attends(lesson, filter))).sort((a,b) => (a.date+a.start).localeCompare(b.date+b.start));
  const current = scheduled.find(lesson => lesson.date+'T'+lesson.start <= nowKey && lesson.date+'T'+endTime(lesson) > nowKey);
  const overdue = [...scheduled].reverse().find(lesson => lesson.date+'T'+endTime(lesson) <= nowKey && lesson.date === dayKey(clock));
  const next = scheduled.find(lesson => lesson.date+'T'+lesson.start > nowKey);
  const upcoming = current || overdue || next;
  const phase = current ? 'current' : overdue ? 'overdue' : 'next';
  const todayFocus = upcoming?.date === today ? upcoming : undefined;
  const todayFocusStudent = todayFocus && data.students.find(student => student.id === todayFocus.studentId);
  const period = mode === 'month'
    ? anchor.toLocaleDateString('ru-RU', {month: 'long', year: 'numeric'}).replace(' г.', '')
    : mode === 'day' ? anchor.toLocaleDateString('ru-RU', {day:'numeric',month:'long',year:'numeric'})
    : days[0].getMonth() === days[6].getMonth() && days[0].getFullYear() === days[6].getFullYear()
      ? `${days[0].getDate()}–${shortDate(days[6])} ${days[6].getFullYear()}`
    : days[0].getFullYear() === days[6].getFullYear()
      ? `${shortDate(days[0])} — ${shortDate(days[6])} ${days[6].getFullYear()}`
      : `${shortDate(days[0])} ${days[0].getFullYear()} — ${shortDate(days[6])} ${days[6].getFullYear()}`;

  function changePeriod(direction: number) {
    if (mode === 'week') {
      setWeekOffset(offset => offset + direction);
      return;
    }
    const date = new Date(anchor);
    if (mode === 'month') {
      date.setDate(1);
      date.setMonth(date.getMonth() + direction);
    } else date.setDate(date.getDate() + direction);
    onAnchorChange(date);
  }

  function renderLesson(lesson: Lesson) {
    const student = data.students.find(item => item.id === lesson.studentId);
    if (!student) return null;
    const name = lesson.groupId ? data.groups?.find(group => group.id === lesson.groupId)?.name || 'Групповое занятие' : studentName(student.name);
    const destination = data.lessons.find(item => item.id === lesson.rescheduledToId);
    return <div key={lesson.id} className={`sv-lesson c${student.color}${lesson.status === 'rescheduled' ? ' is-rescheduled' : lesson.status === 'missed_paid' ? ' is-missed' : ''}`}><button type="button" className="sv-lesson-primary" aria-label={`Открыть занятие ${name}`} onClick={() => onOpenLesson(lesson)}>
      <span className="sv-lesson-time"><strong>{lesson.start}</strong><span>{endTime(lesson)}</span></span>
      <span className={`sv-lesson-avatar c${student.color}`}>{lesson.groupId?<Users size={18}/>:initials(student.name)}</span>
      <span className="sv-lesson-main"><strong>{name}</strong><small>{lesson.groupId?`Группа · ${lesson.participantIds?.length||1} участников`:student.subject || 'Предмет не указан'}</small>{lesson.status === 'planned' && !!lesson.moves?.length && <small>С {formatDateRu(lesson.moves[lesson.moves.length - 1].fromDate,{day:'numeric',month:'long'})}, {lesson.moves[lesson.moves.length - 1].fromStart}</small>}{lesson.status === 'rescheduled' && destination && <small>На {formatDateRu(destination.date,{day:'numeric',month:'long'})}, {destination.start}</small>}</span>
      <span className={`sv-status ${lesson.status === 'done' && lesson.attendance?.[student.id] === 'absent_free' ? 'is-missed' : lesson.status === 'done' ? 'is-done' : lesson.status === 'missed_paid' ? 'is-missed' : lesson.status === 'rescheduled' || lesson.moves?.length ? 'is-moved' : ''}`}>{lesson.status === 'done' && lesson.attendance?.[student.id] === 'absent_free' ? <><UserX size={14}/> Неявка · без оплаты</> : lesson.status === 'done' ? <><Check size={14}/> Проведено</> : lesson.status === 'missed_paid' ? <><UserX size={14}/> Неявка · к оплате</> : lesson.status === 'rescheduled' || lesson.moves?.length ? <><ArrowRightLeft size={14}/> Перенесён</> : 'Запланировано'}</span>
      <ChevronRight className="sv-lesson-chevron" size={17}/>
    </button></div>;
  }

  return <section className={`schedule-v2${mode === 'week' ? ' is-week-view' : ''}`} aria-label="Расписание занятий">
    <div className="sv-toolbar">
      <div className="sv-period"><span className="sv-eyebrow">{mode === 'month' ? 'Месяц' : mode === 'day' ? 'День' : 'Неделя'}</span><h2>{period}</h2></div>
      <div className="sv-nav"><button aria-label={mode === 'month' ? 'Предыдущий месяц' : 'Предыдущий день'} onClick={() => changePeriod(-1)}><ChevronLeft size={19}/></button><button aria-label={mode === 'month' ? 'Следующий месяц' : 'Следующий день'} onClick={() => changePeriod(1)}><ChevronRight size={19}/></button><button className="sv-today" onClick={() => { setWeekOffset(0); onAnchorChange(moscowNow()); }}>Сегодня</button></div>
      <Tabs value={mode} onValueChange={value => { setWeekOffset(0); onModeChange(value); }}><TabsList aria-label="Вид расписания"><TabsTrigger value="day">День</TabsTrigger><TabsTrigger value="week">Неделя</TabsTrigger><TabsTrigger value="month">Месяц</TabsTrigger></TabsList></Tabs>
    </div>
    <div className="sv-filterbar"><div className="sv-filter"><Users size={17}/><span>Ученик</span><Select value={filter} onValueChange={value => value && onFilterChange(value)}><SelectTrigger aria-label="Фильтр по ученику"><SelectValue/></SelectTrigger><SelectContent><SelectItem value="all">Все ученики</SelectItem>{data.students.map(student => <SelectItem key={student.id} value={student.id}>{student.name}</SelectItem>)}</SelectContent></Select></div>{mode === 'week' && <div className="wc-toolbar-actions"><button className="primary" aria-label="Добавить занятие" onClick={() => onOpenLesson(undefined, addDate)}><Plus size={16}/><span>Добавить занятие</span></button></div>}</div>

    {mode === 'week' && <div className="sv-week-overview">
      <WeeklyColumnSchedule data={data} days={days} lessons={visibleWeekLessons} moved={movedWeekLessons} missed={missedWeekLessons} today={today} nowKey={nowKey} filtered={filter !== 'all'} onOpenLesson={onOpenLesson}/>
    </div>}

    {mode === 'day' && <>
      {selectedDay === today && <div className="sv-today-focus" aria-live="polite">{todayFocus && todayFocusStudent ? <><div className="sv-today-focus-info"><span className="sv-eyebrow">{phase === 'current' ? 'Сейчас идёт занятие' : phase === 'overdue' ? 'Ждёт завершения' : 'Ближайшее занятие сегодня'}</span><strong>{todayFocus.groupId ? data.groups?.find(group => group.id === todayFocus.groupId)?.name || 'Групповое занятие' : studentName(todayFocusStudent.name)}</strong><span>{todayFocus.start}–{endTime(todayFocus)} · {todayFocusStudent.subject || 'Занятие'}</span></div><div className="sv-today-focus-actions">{todayFocusStudent.meeting?.startsWith('https://') && <a className="secondary" href={todayFocusStudent.meeting} target="_blank" rel="noopener noreferrer"><ExternalLink size={16}/>Открыть встречу</a>}<button className="secondary" onClick={() => onOpenLesson(todayFocus)}>Открыть занятие</button>{phase !== 'next' && <button className="primary" disabled={saving} onClick={() => todayFocus.groupId ? onOpenLesson(todayFocus) : onMarkDone(todayFocus)}><Check size={16}/>{todayFocus.groupId ? 'Отметить участников' : 'Завершить занятие'}</button>}</div></> : <><div className="sv-today-focus-info"><span className="sv-eyebrow">Сегодня</span><strong>Запланированных занятий больше нет</strong></div><button className="secondary" onClick={() => onOpenLesson(undefined, today)}>Добавить занятие</button></>}</div>}
      <div ref={dayStripRef} className="sv-week-strip" aria-label="Дни недели">{days.map(date => {
        const key = dayKey(date), lessons = weekLessons.filter(lesson => lesson.date === key), moved = movedWeekLessons.filter(lesson => lesson.date === key).length, missed = missedWeekLessons.filter(lesson => lesson.date === key).length;
        return <button key={key} className={`sv-day ${key === selectedDay ? 'is-selected' : ''}`} aria-pressed={key === selectedDay} onClick={() => onAnchorChange(date)}>
          <span className="sv-day-label">{date.toLocaleDateString('ru-RU', {weekday: 'short'})}{key === today && <i>Сегодня</i>}</span>
          <strong>{date.getDate()}</strong>
          <span className="sv-day-count">{pluralLessons(lessons.length)}{moved > 0 && <small> · {moved} перенесено</small>}{missed > 0 && <small> · {missed} неявок</small>}</span>
        </button>;
      })}</div>
      <div className="sv-workspace"><div className="sv-agenda"><div className="sv-agenda-head"><div><span className="sv-eyebrow">Выбранный день</span><h3>{anchor.toLocaleDateString('ru-RU', {weekday: 'long', day: 'numeric', month: 'long'})}</h3></div><button className="primary" aria-label="Добавить занятие" onClick={() => onOpenLesson(undefined, selectedDay)}><Plus size={17}/><span className="sv-add-full">Добавить занятие</span><span className="sv-add-short" aria-hidden="true">Добавить</span></button></div>
        {dayLessons.length ? <div className="sv-lessons">{dayLessons.map((lesson, index) => {
          const start = timeMinutes(lesson.start);
          const previousEnd = dayLessons.slice(0, index).reduce((latest, item) => Math.max(latest, timeMinutes(endTime(item))), 0);
          const gap = start - previousEnd;
          return <Fragment key={lesson.id}>{index > 0 && gap > 0 && <div className="sv-day-break" role="note"><span>{filter === 'all' ? 'Перерыв' : 'Интервал'} · {gap >= 60 ? `${Math.floor(gap/60)} ч${gap % 60 ? ` ${gap % 60} мин` : ''}` : `${gap} мин`}</span><small>{minuteLabel(previousEnd)}–{lesson.start}</small></div>}{renderLesson(lesson)}</Fragment>;
        })}</div> : !movedDayLessons.length && !missedDayLessons.length && <div className="sv-empty"><CalendarDays size={26}/><strong>На этот день занятий нет</strong><p>Выберите другой день или добавьте занятие кнопкой выше.</p></div>}{!!movedDayLessons.length && <div className="sv-moved-list"><h4>Перенесённые занятия</h4>{movedDayLessons.map(renderLesson)}</div>}{!!missedDayLessons.length && <div className="sv-moved-list sv-missed-list"><h4>Неявка ученика · к оплате</h4>{missedDayLessons.map(renderLesson)}</div>}
      </div><aside className="sv-aside"><span className="sv-eyebrow">Эта неделя</span><h3>{pluralLessons(weekLessons.length)}</h3><div className="sv-aside-metrics"><div><Clock3 size={17}/><span>В расписании</span><b>{duration(weekMinutes)}</b></div><div><Check size={17}/><span>Проведено</span><b>{weekLessons.filter(lesson => lesson.status === 'done').length}</b></div>{!!movedWeekLessons.length && <div><ArrowRightLeft size={17}/><span>Перенесено</span><b>{movedWeekLessons.length}</b></div>}{!!missedWeekLessons.length && <div><UserX size={17}/><span>Неявок к оплате</span><b>{missedWeekLessons.length}</b></div>}</div></aside></div>
    </>}

    {mode === 'month' && <div className="sv-month-scroll"><div className="sv-month-grid">{['Пн','Вт','Ср','Чт','Пт','Сб','Вс'].map((label, index) => <span className={`sv-month-weekday${index >= 5 ? ' is-weekend' : ''}`} key={label}>{label}</span>)}{monthGrid(anchor).map(date => {
      const key = dayKey(date), lessons = data.lessons.filter(lesson => lesson.date === key && lesson.status !== 'cancelled' && (filter === 'all' || attends(lesson, filter))).sort((a,b) => a.start.localeCompare(b.start));
      return <div className={`sv-month-day ${date.getMonth() !== anchor.getMonth() ? 'outside' : ''} ${key === today ? 'is-today' : ''}${date.getDay() === 0 || date.getDay() === 6 ? ' is-weekend' : ''}`} key={key}><div className="sv-month-day-top"><button className="sv-month-date" aria-label={`Открыть расписание ${shortDate(date)}`} onClick={() => {onAnchorChange(date);onModeChange('day')}}>{date.getDate()}</button><button className="sv-month-add" aria-label={`Добавить занятие ${shortDate(date)}`} onClick={() => onOpenLesson(undefined,key)}><Plus size={15}/></button></div><div id={`month-lessons-${key}`}>{lessons.map(lesson => {
        const student = data.students.find(item => item.id === lesson.studentId);
        if (!student) return null;
        return <button key={lesson.id} className={`sv-month-event c${student.color}`} title={`${lesson.groupId?data.groups?.find(group=>group.id===lesson.groupId)?.name||'Групповое занятие':student.name} · ${lesson.start}–${endTime(lesson)}${lesson.status === 'rescheduled' ? ' · Перенесён' : lesson.status === 'missed_paid' ? ' · Неявка ученика · к оплате' : ''}`} onClick={() => lesson.groupId?onOpenLesson(lesson):onOpenStudent(student)}><span>{lesson.start}</span>{lesson.groupId?<><Users size={13}/>{data.groups?.find(group=>group.id===lesson.groupId)?.name||'Группа'}</>:studentName(student.name).split(' ')[0]}{lesson.status === 'done' ? <Check size={13} aria-label="Проведено"/> : lesson.status === 'missed_paid' ? <UserX size={13} aria-label="Неявка ученика · к оплате"/> : (lesson.status === 'rescheduled' || !!lesson.moves?.length) && <ArrowRightLeft size={13} aria-label="Перенесён"/>}</button>;
      })}</div></div>;
    })}</div></div>}
  </section>;
}
