'use client';
import {MonthField} from '@/components/form-pickers';

import { ArrowLeft, ArrowRightLeft, Cake, CalendarDays, Check, Clock3, CreditCard, ExternalLink, FileText, PackageCheck, Pencil, Plus, ShieldCheck, Users, Video, Wallet, UserX, X } from 'lucide-react';
import { Data, Student, ageOnDate, birthdayAge, attends, dayKey, moscowNow, endTime, money, normalizePayments, statement, studentAmount, yearsLabel } from '@/lib/model';
import StudentSchedule from '@/components/student-schedule';
import LessonActions from '@/components/profile-lesson-actions';
import PrivateNoteEditor from '@/components/private-note-editor';
import {Dialog,DialogContent,DialogTitle,DialogDescription} from '@/components/ui/dialog';
import {cancelProfileLesson,setPrivateNote} from '@/lib/profile-actions';
import FamilyAccess from '@/components/family-access';
import {PackageCard,PackageCreationDialog} from '@/components/lesson-packages';
import {PaymentDialog} from '@/components/payments';
import {useState} from 'react';
import type {Lesson,Payment} from '@/lib/model';

type Props = {
  data: Data;
  student: Student;
  month: string;
  save: (data: Data) => Promise<boolean>;
  saving: boolean;
  onBack: () => void;
  onEdit: () => void;
  onLesson: () => void;
  onOpenLesson: (lesson: Lesson) => void;
  onReschedule: (lesson: Lesson) => void;
  onScheduleDate: (date: string) => void;
  onManageWeekly: (ruleId: string) => void;
  onManageSeries: (lesson: Lesson) => void;
  onInvoice: () => void;
  onShare: () => void;
  onMonthChange: (month: string) => void;
};

const dateLabel = (date: string, options: Intl.DateTimeFormatOptions = { day: 'numeric', month: 'long', year: 'numeric' }) =>
  new Date(date + 'T12:00:00').toLocaleDateString('ru-RU', options);

export default function StudentProfile({ data, student, month, save, saving, onBack, onEdit, onLesson, onOpenLesson, onReschedule, onScheduleDate, onManageWeekly, onManageSeries, onInvoice, onShare, onMonthChange }: Props) {
  const [activeTab,setActiveTab]=useState<'lessons'|'payments'|'details'>('lessons');
  const [createPackage,setCreatePackage]=useState(false);
  const [paymentDraft,setPaymentDraft]=useState<Payment|null>(null);
  const [noteLesson,setNoteLesson]=useState<Lesson|null>(null);
  const [cancelLesson,setCancelLesson]=useState<Lesson|null>(null);
  const [cancelError,setCancelError]=useState('');
  const [cancelling,setCancelling]=useState(false);
  const actions={onOpenLesson,onReschedule,onCancel:(lesson:Lesson)=>{setCancelError('');setCancelLesson(lesson)},onNote:setNoteLesson};
  const balance = statement(data, student.id, month);
  const lessons = data.lessons.filter(lesson => attends(lesson, student.id)).sort((a, b) => (b.date + b.start).localeCompare(a.date + a.start));
  const payments = (normalizePayments(data).payments || []).filter(payment => payment.studentId === student.id).sort((a, b) => (b.date + b.id).localeCompare(a.date + a.id));
  const periodLessons = lessons.filter(lesson => lesson.date.startsWith(month));
  const periodPayments = payments.filter(payment => payment.date.startsWith(month));
  const packages = (data.packages || []).filter(pack => pack.studentId === student.id).sort((a, b) => b.starts.localeCompare(a.starts));
  const completed = periodLessons.filter(lesson => lesson.status === 'done' && (!lesson.attendance?.[student.id] || lesson.attendance[student.id] === 'present'));
  const cancelled = periodLessons.filter(lesson => lesson.status === 'cancelled');
  const rescheduled = periodLessons.filter(lesson => lesson.status === 'rescheduled');
  const missed = periodLessons.filter(lesson => lesson.status === 'missed_paid' || lesson.status === 'done' && lesson.attendance?.[student.id] === 'absent_paid');
  const rated = completed.filter(lesson => lesson.rating !== undefined);
  const progressed = completed.filter(lesson => lesson.progress !== undefined);
  const averageRating = rated.length ? (rated.reduce((sum, lesson) => sum + lesson.rating!, 0) / rated.length).toFixed(1) : '—';
  const latestProgress = progressed[0]?.progress;
  const actualMinutes = completed.reduce((sum, lesson) => sum + (lesson.actualMinutes ?? lesson.minutes), 0);
  const legacySeries = [...new Set(lessons.filter(lesson => lesson.seriesId && lesson.status === 'planned').map(lesson => lesson.seriesId!))].map(id => lessons.filter(lesson => lesson.seriesId === id && lesson.status === 'planned').sort((a,b)=>(a.date+a.start).localeCompare(b.date+b.start))[0]);
  const initials = student.name.split(' ').slice(0, 2).map(part => part[0]).join('');

  const today=dayKey(moscowNow()),birthdayToday=birthdayAge(student.birthDate,today);
  return <div className="student-profile-page">
    <div className="student-profile-actions">
      <button className="secondary" title="К списку учеников" onClick={onBack}><ArrowLeft size={16}/>К списку учеников</button>
      <div className="student-profile-action-group">
        <button className="secondary" title="Ссылки и доступ" onClick={onShare}><ShieldCheck size={16}/>Ссылки и доступ</button>
        <button className="primary" onClick={onLesson}><Plus size={17}/>Добавить занятие</button>
      </div>
    </div>
    {birthdayToday!==null&&<div className="birthday-notice birthday-profile-notice" role="status"><Cake size={22}/><div><strong>Сегодня день рождения!</strong><span>{student.name} исполняется {yearsLabel(birthdayToday)}.</span></div></div>}

    <section className="student-profile-hero panel">
      <div className={'student-profile-avatar c' + student.color}>{student.avatar?<img src={'/api/student-avatar?key='+encodeURIComponent(student.avatar)} alt=""/>:initials}</div>
      <div className="student-profile-identity">
        <div className="eyebrow">ПРОФИЛЬ УЧЕНИКА</div>
        <h1>{student.name}</h1>
        <p>{student.subject || 'Предмет не указан'} <span>·</span> {money(student.rate)} / {student.mode === 'hour' ? 'час' : 'занятие'} <span>·</span> {student.minutes ?? data.profile?.minutes ?? 60} мин по умолчанию</p>
        {student.birthDate&&<p className="student-birthday-meta"><Cake size={15}/> День рождения: {new Date(student.birthDate+'T12:00:00').toLocaleDateString('ru-RU',{day:'numeric',month:'long',year:'numeric'})}{ageOnDate(student.birthDate,today)!==null?` · ${yearsLabel(ageOnDate(student.birthDate,today)!)}`:''}</p>}
      </div>
      <div className="student-profile-links">
        <button type="button" className="secondary" onClick={onEdit}><Pencil size={15}/>Изменить данные</button>
        {student.meeting && <a className="secondary" href={student.meeting} target="_blank" rel="noreferrer"><Video size={16}/>Видеовстреча</a>}
        {student.materials && <a className="secondary" href={student.materials} target="_blank" rel="noreferrer"><ExternalLink size={16}/>Материалы</a>}
      </div>
    </section>

    <div className="student-profile-controls">
    <nav className="student-profile-tabs" aria-label="Разделы профиля">
      <button type="button" className={activeTab==='lessons'?'active':''} aria-current={activeTab==='lessons'?'page':undefined} onClick={()=>setActiveTab('lessons')}>Занятия</button>
      <button type="button" className={activeTab==='payments'?'active':''} aria-current={activeTab==='payments'?'page':undefined} onClick={()=>setActiveTab('payments')}>Оплата и абонементы</button>
      <button type="button" className={activeTab==='details'?'active':''} aria-current={activeTab==='details'?'page':undefined} onClick={()=>setActiveTab('details')}>Данные</button>
    </nav>
    {activeTab!=='details'&&<label className="month-picker student-profile-period">Период для итогов и истории <MonthField aria-label="Период для итогов и истории" value={month} onChange={event => event.target.value && onMonthChange(event.target.value)}/></label>}
    </div>

    {activeTab==='payments'&&<section className="student-profile-metrics payment-metrics" aria-label="Показатели ученика">
      {activeTab==='payments'&&<>
      <article className="student-metric"><span className="metric-icon orange"><Wallet size={18}/></span><span>К оплате на конец периода</span><strong>{money(balance.due)}</strong><small>{balance.credit ? `Аванс ${money(balance.credit)}` : `Поступило ${money(balance.received)}`}</small></article>
      <article className="student-metric"><span className="metric-icon blue"><CreditCard size={18}/></span><span>Оплат за период</span><strong>{periodPayments.length}</strong><small>Всего {money(periodPayments.reduce((sum, payment) => sum + payment.amount, 0))}</small></article>
      </>}
    </section>}

    {activeTab==='lessons'&&<>
    <StudentSchedule data={data} student={student} month={month} onMonthChange={onMonthChange} onScheduleDate={onScheduleDate} {...actions}/>
    <section className="panel profile-student-note"><div className="student-section-heading"><div><h2>Личная заметка об ученике</h2><p className="muted">Только для преподавателя</p></div></div><PrivateNoteEditor key={student.id} value={student.privateNote||''} saving={saving} label="Особенности обучения и договорённости" onSave={text=>save(setPrivateNote(data,'student',student.id,text))}/></section>
    {!!data.weeklyRules?.some(rule=>(rule.lesson.participantIds||[rule.lesson.studentId]).includes(student.id)&&(!rule.untilDate||rule.untilDate>=dayKey(moscowNow())))&&<section className="panel student-weekly-rules"><div className="student-section-heading"><div><h2>Еженедельное расписание</h2><p className="muted">Управляйте всей серией одним действием</p></div></div><div className="student-weekly-rule-list">{data.weeklyRules.filter(rule=>(rule.lesson.participantIds||[rule.lesson.studentId]).includes(student.id)&&(!rule.untilDate||rule.untilDate>=dayKey(moscowNow()))).map(rule=><div className="student-weekly-rule" key={rule.id}><div><strong>{rule.lesson.groupId?`Группа «${data.groups?.find(group=>group.id===rule.lesson.groupId)?.name||'Групповое занятие'}»`:'Индивидуальные занятия'}</strong><span>{Object.entries(rule.times).sort(([a],[b])=>Number(a)-Number(b)).map(([day,time])=>`${['Пн','Вт','Ср','Чт','Пт','Сб','Вс'][Number(day)]} ${time}`).join(' · ')}</span></div><button type="button" className="secondary" onClick={()=>onManageWeekly(rule.id)}><Pencil size={15}/>Изменить или удалить</button></div>)}</div></section>}

    {!!legacySeries.length&&<section className="panel student-weekly-rules"><div className="student-section-heading"><div><h2>Ранее созданные серии</h2><p className="muted">Занятия, созданные с ограничением по количеству недель</p></div></div><div className="student-weekly-rule-list">{legacySeries.map(lesson=><div className="student-weekly-rule" key={lesson.seriesId}><div><strong>{lesson.groupId?`Группа «${data.groups?.find(group=>group.id===lesson.groupId)?.name||'Групповое занятие'}»`:'Серия занятий'}</strong><span>Ближайшее занятие: {dateLabel(lesson.date)} · {lesson.start} · запланировано {data.lessons.filter(item=>item.seriesId===lesson.seriesId&&item.status==='planned').length}</span></div><button type="button" className="secondary" onClick={()=>onManageSeries(lesson)}><Pencil size={15}/>Изменить или удалить</button></div>)}</div></section>}

    </>}

    <section className="student-profile-columns profile-tab-content">
      {activeTab==='lessons'&&
      <div className="panel student-history-panel">
        <div className="student-section-heading"><div><h2>История занятий</h2><p className="muted">Занятия и изменения расписания за выбранный период</p></div></div>
        <div className="student-lesson-history">{periodLessons.map(lesson => {
          const status = lesson.status === 'done' ? lesson.attendance?.[student.id] === 'absent_free' ? 'Пропуск · без оплаты' : lesson.attendance?.[student.id] === 'absent_paid' ? 'Пропуск · к оплате' : 'Проведено' : lesson.status === 'cancelled' ? 'Отменено' : lesson.status === 'rescheduled' ? 'Перенесён' : lesson.status === 'missed_paid' ? 'Неявка ученика · к оплате' : lesson.moves?.length ? 'Перенесён · запланирован' : 'Запланировано';
          const destination = data.lessons.find(item => item.id === lesson.rescheduledToId);
          const duration = lesson.status === 'done' ? (lesson.actualMinutes ?? lesson.minutes) : lesson.minutes;
          const charged = lesson.status === 'done' ? studentAmount(lesson, student.id) : 0;
          return <article className="student-history-row" key={lesson.id}>
            <div className={'lesson-status-mark ' + (lesson.status === 'done' && lesson.attendance?.[student.id]?.startsWith('absent_') ? 'missed_paid' : lesson.moves?.length && lesson.status === 'planned' ? 'rescheduled' : lesson.status)}>{lesson.status === 'done' ? lesson.attendance?.[student.id]?.startsWith('absent_') ? <UserX size={15}/> : <Check size={15}/> : lesson.status === 'cancelled' ? <X size={15}/> : lesson.status === 'missed_paid' ? <UserX size={15}/> : lesson.status === 'rescheduled' || lesson.moves?.length ? <ArrowRightLeft size={15}/> : <CalendarDays size={15}/>}</div>
            <div className="student-history-main"><strong>{dateLabel(lesson.date, { weekday: 'short', day: 'numeric', month: 'long' })}</strong>{lesson.groupId&&<small className="student-group-label"><Users size={13}/>Группа «{data.groups?.find(group=>group.id===lesson.groupId)?.name||'Групповое занятие'}»</small>}<span><Clock3 size={13}/>{lesson.start}–{endTime(lesson)} · {duration} мин{lesson.status === 'done' && lesson.actualMinutes !== undefined && lesson.actualMinutes !== lesson.minutes ? ` (план ${lesson.minutes} мин)` : ''}</span>{lesson.status === 'rescheduled' && destination && <small className="reschedule-destination"><ArrowRightLeft size={13}/>На {dateLabel(destination.date)}, {destination.start}</small>}{lesson.status === 'planned' && !!lesson.moves?.length && <small>С {dateLabel(lesson.moves[lesson.moves.length - 1].fromDate)}, {lesson.moves[lesson.moves.length - 1].fromStart}</small>}{lesson.homework && <small>Домашнее задание: {lesson.homework}</small>}{lesson.status === 'done' && (lesson.rating !== undefined || lesson.progress !== undefined) && <div className="student-history-rating">{lesson.rating !== undefined && <span><b>{'★'.repeat(lesson.rating)}{'☆'.repeat(5-lesson.rating)}</b> {lesson.rating}/5</span>}{lesson.progress !== undefined && <span>Прогресс {lesson.progress}%</span>}<small>{lesson.shareProgress ? 'Видно ученику' : 'Только для вас'}</small></div>}{lesson.status === 'done' && lesson.summary && <small className="student-history-summary">Итог: {lesson.summary}{lesson.shareSummary ? ' · виден ученику' : ' · только для вас'}</small>}</div>
            <div className="student-history-result"><span className={'lesson-status-label ' + (lesson.status === 'done' && lesson.attendance?.[student.id]?.startsWith('absent_') ? 'missed_paid' : lesson.moves?.length && lesson.status === 'planned' ? 'rescheduled' : lesson.status)}>{status}</span><strong>{lesson.status === 'cancelled' || lesson.status === 'rescheduled' ? '—' : money(lesson.status === 'done' ? charged : studentAmount(lesson, student.id))}</strong></div>
            <div className="profile-history-actions"><button type="button" className="secondary" onClick={()=>onOpenLesson(lesson)}>Открыть занятие</button><LessonActions lesson={lesson} {...actions}/>{lesson.note&&<p className="profile-note-preview">Личная заметка: {lesson.note}</p>}</div>
          </article>;
        })}{!periodLessons.length && <p className="empty-message">За этот период занятий нет.</p>}</div>
      </div>
      }

      {activeTab!=='lessons'&&<div className="student-profile-side-column">
        {activeTab==='payments'&&<>
        <section className="panel student-finance-panel">
          <div className="student-section-heading"><div><h2>Оплата</h2><p className="muted">Баланс за выбранный период</p></div><FileText size={18}/></div>
          <div className="student-balance-lines"><div><span>Долг на начало</span><strong>{money(Math.max(0, balance.opening))}</strong></div><div><span>Начислено за занятия и неявки</span><strong>{money(balance.billed)}</strong></div><div><span>Получено оплат</span><strong>{money(balance.received)}</strong></div><div className="student-balance-due"><span>{balance.credit ? 'Аванс' : 'К оплате'}</span><strong>{money(balance.credit || balance.due)}</strong></div></div>
          <button className="primary full" disabled={saving} onClick={()=>setPaymentDraft({id:crypto.randomUUID(),studentId:student.id,date:dayKey(moscowNow()),amount:0,note:''})}><Plus size={16}/>Записать платёж</button>
          <button className="secondary full" onClick={onInvoice}>Открыть подробный счёт</button>
          <div className="student-payment-history"><h3>Последние оплаты</h3>{payments.slice(0, 5).map(payment => <div className="student-payment-row" key={payment.id}><span>{dateLabel(payment.date, { day: 'numeric', month: 'short', year: 'numeric' })}{payment.note && <small>{payment.note}</small>}</span><strong>+{money(payment.amount)}</strong></div>)}{!payments.length && <p className="muted">Оплат пока нет</p>}</div>
        </section>

        <section className="panel student-packages-panel">
          <div className="student-section-heading"><div><h2>Абонементы</h2><p className="muted">Баланс занятий и управление применением</p></div><PackageCheck size={18}/></div>
          <button className="secondary full" onClick={()=>setCreatePackage(true)}><Plus size={16}/>Назначить абонемент</button>
          <div className="student-package-cards">{packages.map(pack => <PackageCard key={pack.id} data={data} pack={pack} save={save} saving={saving} compact/>)}</div>
          {!packages.length&&<p className="muted">Абонементов пока нет.</p>}
        </section>
        </>}

        {activeTab==='details'&&<><section className="panel student-contact-panel"><h2>Контакты и обучение</h2><div className="student-contact-grid">{student.birthDate && <div><span>Дата рождения</span><strong>{new Date(student.birthDate+'T12:00:00').toLocaleDateString('ru-RU',{day:'numeric',month:'long',year:'numeric'})}</strong></div>}{student.email && <div><span>Email</span><strong>{student.email}</strong></div>}{student.phone && <div><span>Телефон</span><strong>{student.phone}</strong></div>}{student.parentName && <div><span>Родитель</span><strong>{student.parentName}</strong></div>}{student.parentPhone && <div><span>Телефон родителя</span><strong>{student.parentPhone}</strong></div>}{student.learning && <div><span>Материалы и программа</span><strong>{student.learning}</strong></div>}{student.goals && <div><span>Цели обучения</span><strong>{student.goals}</strong></div>}</div>{!student.email && !student.phone && !student.parentName && !student.parentPhone && !student.learning && !student.goals && <p className="muted">Контактные данные и цели обучения пока не заполнены.</p>}<button className="text-button" onClick={onEdit}><Pencil size={14}/>Изменить данные ученика</button></section><section className="panel family-profile-access-panel"><FamilyAccess studentId={student.id}/></section></>}
      </div>}
    </section>
    {activeTab==='lessons'&&<section className="panel profile-lesson-totals" aria-label="Итоги за выбранный месяц"><h2>Итоги за {new Date(month+'-01T12:00:00').toLocaleDateString('ru-RU',{month:'long',year:'numeric'})}</h2><dl><div><dt>Проведено</dt><dd>{completed.length} · {Math.floor(actualMinutes/60)} ч {actualMinutes%60} мин</dd></div><div><dt>Отменено / перенесено</dt><dd>{cancelled.length} / {rescheduled.length}</dd></div><div><dt>Неявки к оплате</dt><dd>{missed.length} · {money(missed.reduce((sum,lesson)=>sum+studentAmount(lesson,student.id),0))}</dd></div>{rated.length>0&&<div><dt>Средняя оценка</dt><dd>{averageRating} / 5</dd></div>}{latestProgress!==undefined&&<div><dt>Последний прогресс</dt><dd>{latestProgress}%</dd></div>}</dl></section>}
    <Dialog open={!!noteLesson} onOpenChange={value=>!value&&!saving&&setNoteLesson(null)}><DialogContent><DialogTitle>Личная заметка к занятию</DialogTitle><DialogDescription>{noteLesson?`${student.name} · ${dateLabel(noteLesson.date)} · ${noteLesson.start}. Только для преподавателя.`:'Только для преподавателя'}</DialogDescription>{noteLesson&&<PrivateNoteEditor key={noteLesson.id} label="Заметка к занятию" value={noteLesson.note||''} saving={saving} onSave={text=>save(setPrivateNote(data,'lesson',noteLesson.id,text))} onCancel={()=>setNoteLesson(null)}/>}</DialogContent></Dialog>
    <Dialog open={!!cancelLesson} onOpenChange={value=>!value&&!saving&&!cancelling&&setCancelLesson(null)}><DialogContent><DialogTitle>Отменить занятие?</DialogTitle><DialogDescription>{cancelLesson?`${student.name} · ${dateLabel(cancelLesson.date)} · ${cancelLesson.start}–${endTime(cancelLesson)}. Отменится только это занятие. Остальные занятия серии сохранятся.`:''}</DialogDescription>{cancelError&&<p role="alert">{cancelError}</p>}<div className="profile-lesson-actions"><button type="button" className="secondary" disabled={saving||cancelling} onClick={()=>setCancelLesson(null)}>Оставить занятие</button><button type="button" className="primary" disabled={saving||cancelling} onClick={async()=>{if(!cancelLesson||cancelling||saving)return;setCancelling(true);try{if(await save(cancelProfileLesson(data,cancelLesson.id)))setCancelLesson(null);else setCancelError('Не удалось отменить. Попробуйте ещё раз.')}catch(error){setCancelError(error instanceof Error?error.message:'Не удалось отменить занятие')}finally{setCancelling(false)}}}>Подтвердить отмену</button></div></DialogContent></Dialog>
    <PaymentDialog key={paymentDraft?.id||'closed'} data={data} draft={paymentDraft} setDraft={setPaymentDraft} save={save} saving={saving} contextText={`Получатель выбран из профиля: ${student.name}. При необходимости его можно изменить.`}/>
    <PackageCreationDialog key={createPackage?student.id+'-open':student.id+'-closed'} data={data} save={save} saving={saving} open={createPackage} onOpenChange={setCreatePackage} initialStudentId={student.id}/>
  </div>;
}
