'use client';

import {Check, Plus, Users} from 'lucide-react';
import {useEffect, useState} from 'react';
import type {CSSProperties} from 'react';
import type {Data, Lesson} from '@/lib/model';
import {dayKey, endTime} from '@/lib/model';
import {layoutScheduleDay, minuteLabel, timeMinutes} from '@/lib/schedule-layout';

type Props = {
  data: Data;
  days: Date[];
  lessons: Lesson[];
  moved: Lesson[];
  missed: Lesson[];
  today: string;
  nowKey: string;
  onOpenLesson: (lesson?: Lesson, date?: string) => void;
};

const displayedMinutes = (lesson: Lesson) => timeMinutes(endTime(lesson)) - timeMinutes(lesson.start);

export default function WeeklyTimeGrid({data, days, lessons, moved, missed, today, nowKey, onOpenLesson}: Props) {
  const [scale, setScale] = useState(1.5);
  const starts = lessons.map(lesson => timeMinutes(lesson.start));
  const ends = lessons.map(lesson => timeMinutes(endTime(lesson)));
  const start = lessons.length ? Math.floor(Math.min(...starts) / 60) * 60 : 8 * 60;
  const end = lessons.length ? Math.max(start + 8 * 60, Math.ceil(Math.max(...ends) / 60) * 60) : 20 * 60;
  const height = (end - start) * scale;
  const hours = Array.from({length: (end - start) / 60 + 1}, (_, index) => start + index * 60);
  const nowMinutes = timeMinutes(nowKey.slice(11));
  useEffect(() => {
    const update = () => setScale(window.innerWidth < 768 ? 2 : Math.max(1.5, Math.min(2, window.innerHeight / 600)));
    window.addEventListener('resize', update, {passive: true});
    update();
    return () => window.removeEventListener('resize', update);
  }, []);

  return <div className="sv-time-scroll" style={{'--sv-hour-height': `${60 * scale}px`, '--sv-half-hour-height': `${30 * scale}px`} as CSSProperties} role="region" aria-label="Недельная сетка времени. На узком экране прокручивается по горизонтали" tabIndex={0}>
    <div className="sv-time-grid" aria-label="Все занятия на неделю">
      <div className="sv-time-axis" aria-hidden="true"><div className="sv-time-axis-head">МСК</div><div className="sv-time-axis-body" style={{height}}>{hours.map(hour => <span key={hour} style={{top: (hour - start) * scale}}>{minuteLabel(hour)}</span>)}</div></div>
      {days.map(date => {
        const key = dayKey(date);
        const dayLessons = lessons.filter(lesson => lesson.date === key);
        const other = [...moved, ...missed].filter(lesson => lesson.date === key);
        const label = date.toLocaleDateString('ru-RU', {weekday: 'long', day: 'numeric', month: 'long'});
        return <section key={key} className={`sv-time-day${key === today ? ' is-today' : ''}`} aria-label={label}>
          <header className="sv-time-day-head"><div><span>{date.toLocaleDateString('ru-RU', {weekday: 'short'})}</span><strong>{date.getDate()}</strong></div><small>{dayLessons.length} зан.</small><button type="button" aria-label={`Добавить занятие ${label}`} onClick={() => onOpenLesson(undefined, key)}><Plus size={16}/></button></header>
          <div className="sv-time-day-body" style={{height}}>
            {!dayLessons.length && <span className="sv-time-empty">Занятий нет</span>}
            {layoutScheduleDay(dayLessons, displayedMinutes).map(({lesson, lane, columns}) => {
              const minutes = displayedMinutes(lesson);
              const student = data.students.find(item => item.id === lesson.studentId);
              const name = lesson.groupId ? data.groups?.find(group => group.id === lesson.groupId)?.name || 'Групповое занятие' : student?.name.replace(/^Демо\s*·\s*/, '') || 'Ученик';
              const status = lesson.status === 'done' ? 'Проведено' : lesson.date + 'T' + lesson.start <= nowKey && lesson.date + 'T' + endTime(lesson) > nowKey ? 'Идёт сейчас' : 'Запланировано';
              const description = `${name}, ${lesson.start}–${endTime(lesson)}, ${minutes} мин. ${status}`;
              return <article key={lesson.id} className={`sv-time-event c${student?.color ?? 0}${minutes < 60 ? ' is-short' : ''}${minutes < 20 ? ' is-tiny' : ''}${columns > 1 ? ' is-overlapping' : ''}${lesson.status === 'done' ? ' is-done' : ''}`} style={{top: (timeMinutes(lesson.start) - start) * scale, height: minutes * scale, left: `calc(${lane * 100 / columns}% + 5px)`, width: `calc(${100 / columns}% - 10px)`}}>
                <button type="button" className="sv-time-event-main" title={description} aria-label={`${description}. Открыть занятие`} onClick={() => onOpenLesson(lesson)}><time>{lesson.start}<span className="sv-time-end">–{endTime(lesson)}</span>{lesson.status === 'done' && <Check size={12}/>}</time><strong>{lesson.groupId && <Users size={12}/>} {name}</strong><small>{lesson.groupId ? `${lesson.participantIds?.length || 1} участников` : student?.subject || 'Занятие'}</small></button>
              </article>;
            })}
            {key === today && nowMinutes >= start && nowMinutes < end && <div className="sv-time-now" style={{top: (nowMinutes - start) * scale}} aria-label={`Сейчас ${minuteLabel(nowMinutes)} по Москве`}/>}
          </div>
          {!!other.length && <div className="sv-time-other">{other.map(lesson => <button key={lesson.id} onClick={() => onOpenLesson(lesson)}>{lesson.status === 'rescheduled' ? 'Перенесено' : 'Неявка · к оплате'} · {lesson.start}</button>)}</div>}
        </section>;
      })}
    </div>
  </div>;
}
