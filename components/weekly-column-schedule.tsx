'use client';

import {useEffect, useRef, useState} from 'react';
import {ArrowRightLeft, Check, CircleDot, Clock3, Plus, UserX} from 'lucide-react';
import type {Data, Lesson} from '@/lib/model';
import {dayKey, endTime, lessonTotal, money} from '@/lib/model';
import {minuteLabel, scheduleDayEntries, scheduleLessonPhase, timeMinutes} from '@/lib/schedule-layout';

type Props = {
  data: Data;
  days: Date[];
  lessons: Lesson[];
  moved: Lesson[];
  missed: Lesson[];
  today: string;
  nowKey: string;
  filtered: boolean;
  onOpenLesson: (lesson?: Lesson, date?: string) => void;
};

const displayMinutes = (lesson: Lesson) => timeMinutes(endTime(lesson)) - timeMinutes(lesson.start);
const duration = (minutes: number) => minutes < 60 ? `${minutes} мин` : `${Math.floor(minutes / 60)} ч${minutes % 60 ? ` ${minutes % 60} мин` : ''}`;
const lessonCount = (count: number) => `${count} ${count % 10 === 1 && count % 100 !== 11 ? 'занятие' : [2, 3, 4].includes(count % 10) && ![12, 13, 14].includes(count % 100) ? 'занятия' : 'занятий'}`;
const phaseLabels: Record<string, string> = {planned:'Запланировано',current:'Идёт сейчас',elapsed:'Время прошло',done:'Проведено',absent:'Неявка',rescheduled:'Перенесено',missed_paid:'Неявка · к оплате'};

export default function WeeklyColumnSchedule({data, days, lessons, moved, missed, today, nowKey, filtered, onOpenLesson}: Props) {
  const [showSummary, setShowSummary] = useState(true);
  const scrollRef = useRef<HTMLDivElement>(null);
  const weekStart = dayKey(days[0]);
  const minutes = lessons.reduce((sum, lesson) => sum + displayMinutes(lesson), 0);
  const billed = [...lessons.filter(lesson => lesson.status === 'done'), ...missed].reduce((sum, lesson) => sum + lessonTotal(lesson), 0);

  useEffect(() => {
    const mobile = window.matchMedia('(max-width: 760px)');
    const adaptSummary = () => setShowSummary(!mobile.matches);
    adaptSummary();
    mobile.addEventListener('change', adaptSummary);
    return () => mobile.removeEventListener('change', adaptSummary);
  }, []);

  useEffect(() => {
    const scroll = scrollRef.current;
    if (!scroll) return;
    const revealToday = () => {
      const currentDay = scroll.querySelector<HTMLElement>('.is-today');
      scroll.scrollLeft = currentDay ? currentDay.offsetLeft - (scroll.clientWidth - currentDay.offsetWidth) / 2 : 0;
    };
    revealToday();
    const observer = new ResizeObserver(revealToday);
    observer.observe(scroll);
    return () => observer.disconnect();
  }, [weekStart, today]);

  return <>
    <div className={`wc-summary${showSummary ? '' : ' is-collapsed'}`}>
      {showSummary && <div id="weekly-column-summary" className="wc-summary-values"><div><span>За неделю</span><strong>{lessonCount(lessons.length)}</strong><small>{lessons.filter(lesson => lesson.status === 'done').length} проведено</small></div><div><span>Занятость за неделю</span><strong>{duration(minutes)}</strong><small>В среднем {duration(Math.round(minutes / 7))} в день</small></div><div><span>Начислено за неделю</span><strong>{money(billed)}</strong><small>Проведённые занятия и платные неявки</small></div></div>}
      <button type="button" className="secondary" aria-expanded={showSummary} onClick={() => setShowSummary(value => !value)}>{showSummary ? 'Скрыть итоги' : 'Показать итоги'}</button>
    </div>
    <div ref={scrollRef} className="wc-scroll" role="region" aria-label="Недельное расписание по дням. Прокручивается по горизонтали" tabIndex={0}>
      <div className="wc-columns">{days.map(date => {
        const key = dayKey(date);
        const dayLessons = lessons.filter(lesson => lesson.date === key);
        const other = [...moved, ...missed].filter(lesson => lesson.date === key).sort((a, b) => a.start.localeCompare(b.start));
        const dayMinutes = dayLessons.reduce((sum, lesson) => sum + displayMinutes(lesson), 0);
        const dayBilled = [...dayLessons.filter(lesson => lesson.status === 'done'), ...missed.filter(lesson => lesson.date === key)].reduce((sum, lesson) => sum + lessonTotal(lesson), 0);
        const label = date.toLocaleDateString('ru-RU', {weekday:'long', day:'numeric', month:'long'});
        return <section className={`wc-day${key === today ? ' is-today' : ''}`} key={key} aria-label={label} aria-current={key === today ? 'date' : undefined}>
          <header className="wc-day-header"><strong>{date.toLocaleDateString('ru-RU',{weekday:'long'})}</strong><span>{date.toLocaleDateString('ru-RU',{day:'numeric',month:'long'})}{key === today && <i>Сегодня</i>}</span><small>{lessonCount(dayLessons.length)}</small><div className="wc-day-metrics"><span><Clock3 size={13}/>{duration(dayMinutes)}</span><span title="Начислено за проведённые занятия и платные неявки" aria-label={`Начислено ${money(dayBilled)}`}>{money(dayBilled)}</span></div></header>
          <button type="button" className="wc-add" aria-label={`Добавить занятие: ${label}`} title={`Добавить занятие: ${label}`} onClick={() => onOpenLesson(undefined, key)}><Plus size={18}/></button>
          <div className="wc-day-lessons">{scheduleDayEntries(dayLessons, displayMinutes).map(({lesson, gap, previousEnd, overlap, first}) => {
            const student = data.students.find(item => item.id === lesson.studentId);
            const name = lesson.groupId ? data.groups?.find(group => group.id === lesson.groupId)?.name || 'Групповое занятие' : student?.name.replace(/^Демо\s*·\s*/, '') || 'Ученик';
            let phase = scheduleLessonPhase(lesson, nowKey);
            if (phase === 'done' && lesson.attendance && Object.values(lesson.attendance).length && Object.values(lesson.attendance).every(value => value !== 'present')) phase = 'absent';
            const status = phaseLabels[phase] || phase;
            return <div className="wc-entry" key={lesson.id}>
              {!first && <div className={`wc-gap${overlap ? ' is-overlap' : ''}`} role="note" title={overlap ? 'Занятия пересекаются по времени' : `${minuteLabel(previousEnd)}–${lesson.start}`}><span>{overlap ? 'Пересечение по времени' : gap ? `${filtered ? 'Интервал' : 'Перерыв'} ${duration(gap)}` : 'Без перерыва'}</span>{gap > 0 && <small>{minuteLabel(previousEnd)}–{lesson.start}</small>}</div>}
              <button type="button" className={`wc-lesson phase-${phase}`} aria-label={`${name}, ${lesson.start}–${endTime(lesson)}. ${status}. Открыть занятие`} onClick={() => onOpenLesson(lesson)}>
                <span className="wc-lesson-time"><time>{lesson.start}</time><small>до</small><time>{endTime(lesson)}</time></span>
                <span className="wc-lesson-identity"><strong>{name}</strong><small>{lesson.groupId ? `Группа · ${lesson.participantIds?.length || 1} участников` : student?.subject || 'Предмет не указан'}</small></span>
                <span className={`wc-lesson-status status-${phase}`} title={phase === 'elapsed' ? 'Время занятия прошло. Отметьте результат в карточке занятия.' : status}>{phase === 'current' ? <CircleDot size={12}/> : phase === 'done' ? <Check size={12}/> : phase === 'absent' ? <UserX size={12}/> : <Clock3 size={12}/>}<span>{status}</span></span>
              </button>
            </div>;
          })}{!dayLessons.length && <p className="wc-empty">Занятий нет</p>}{!!other.length && <div className="wc-other">{other.map(lesson => <button type="button" key={lesson.id} onClick={() => onOpenLesson(lesson)}>{lesson.status === 'rescheduled' ? <ArrowRightLeft size={14}/> : <UserX size={14}/>}<span>{lesson.start} · {phaseLabels[lesson.status]}</span></button>)}</div>}</div>
          <div className="wc-day-footer"><span className="wc-footer-date">{date.toLocaleDateString('ru-RU', {weekday:'long', day:'numeric', month:'short'})}</span><button type="button" className="wc-add wc-add-bottom" aria-label={`Добавить занятие: ${label}`} title={`Добавить занятие: ${label}`} onClick={() => onOpenLesson(undefined, key)}><Plus size={16}/><span>Добавить занятие</span></button></div>
        </section>;
      })}</div>
    </div>
  </>;
}
