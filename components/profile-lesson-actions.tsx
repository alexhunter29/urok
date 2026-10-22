'use client';
import type {Lesson} from '@/lib/model';

export type ProfileLessonActions = {
  onOpenLesson: (lesson: Lesson) => void;
  onReschedule: (lesson: Lesson) => void;
  onCancel: (lesson: Lesson) => void;
  onNote: (lesson: Lesson) => void;
};

export default function LessonActions({lesson, onOpenLesson, onReschedule, onCancel, onNote}: ProfileLessonActions & {lesson: Lesson}) {
  return <div className="profile-lesson-actions" aria-label="Действия с занятием">
    {lesson.groupId ? <button type="button" className="secondary" onClick={() => onOpenLesson(lesson)}>Управление групповым занятием</button> : <>
      {lesson.status === 'planned' && <><button type="button" className="secondary" onClick={() => onReschedule(lesson)}>Перенести</button><button type="button" className="secondary" onClick={() => onCancel(lesson)}>Отменить</button></>}
      <button type="button" className="secondary" onClick={() => onNote(lesson)}>{lesson.note ? 'Заметка · есть' : 'Заметка'}</button>
    </>}
  </div>;
}
