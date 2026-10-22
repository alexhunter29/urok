import type {Data,Lesson} from './model';

export function upcomingProfileLessons(lessons:Lesson[], nowKey:string):Lesson[] {
  const today=nowKey.slice(0,10),nowMinutes=Number(nowKey.slice(11,13))*60+Number(nowKey.slice(14,16));
  return lessons.filter(lesson=>lesson.status==='planned'&&(lesson.date>today||lesson.date===today&&Number(lesson.start.slice(0,2))*60+Number(lesson.start.slice(3))+lesson.minutes>nowMinutes)).sort((a,b)=>(a.date+a.start).localeCompare(b.date+b.start)).slice(0,3);
}

export function setPrivateNote(data:Data, kind:'student'|'lesson', id:string, text:string):Data {
  if (typeof text !== 'string' || text.length > 2000) throw Error('Заметка должна быть не длиннее 2000 символов');
  if (kind === 'student') {
    if (!data.students.some(item => item.id === id)) throw Error('Ученик не найден');
    return {...data, students:data.students.map(item => item.id === id ? {...item,privateNote:text} : item)};
  }
  if (!data.lessons.some(item => item.id === id)) throw Error('Занятие не найдено');
  return {...data, lessons:data.lessons.map(item => item.id === id ? {...item,note:text} : item)};
}

export function cancelProfileLesson(data:Data, id:string):Data {
  const lesson = data.lessons.find(item => item.id === id);
  if (!lesson || lesson.status !== 'planned') throw Error('Обновите профиль: занятие уже изменено');
  if (lesson.groupId) throw Error('Откройте управление групповым занятием');
  return {...data,lessons:data.lessons.map(item => item.id === id ? {...item,status:'cancelled'} : item)};
}
