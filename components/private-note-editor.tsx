'use client';
import {useState} from 'react';

export default function PrivateNoteEditor({value, saving, onSave, onCancel, label}: {value:string;saving:boolean;onSave:(text:string)=>Promise<boolean>;onCancel?:()=>void;label:string}) {
  const [text, setText] = useState(value);
  const [editing, setEditing] = useState(!!onCancel);
  const [pending, setPending] = useState(false);
  const [error, setError] = useState('');
  if (!editing) return <div className="profile-private-note"><p className={value ? '' : 'muted'}>{value || 'Добавьте особенности обучения и важные договорённости.'}</p><button type="button" className="secondary" onClick={() => {setText(value);setEditing(true);}}>{value ? 'Изменить заметку' : 'Добавить заметку'}</button></div>;
  return <form className="profile-note-form" onSubmit={async event => {
    event.preventDefault();
    if (pending || saving) return;
    setPending(true);setError('');
    try {if (await onSave(text)) {if (onCancel) onCancel();else setEditing(false);} else setError('Не удалось сохранить. Текст сохранён в форме — попробуйте ещё раз.');}
    catch {setError('Не удалось сохранить. Текст сохранён в форме — попробуйте ещё раз.');}
    finally {setPending(false);}
  }}><label>{label}<textarea value={text} maxLength={2000} rows={4} onChange={event => setText(event.target.value)} disabled={pending || saving}/></label><small>Только для преподавателя · {text.length}/2000</small>{error && <p role="alert">{error}</p>}<div className="profile-lesson-actions"><button className="primary" disabled={pending || saving}>{pending ? 'Сохранение…' : 'Сохранить'}</button><button type="button" className="secondary" disabled={pending || saving} onClick={() => {if(onCancel) onCancel();else {setEditing(false);setError('');}}}>Отмена</button></div></form>;
}
