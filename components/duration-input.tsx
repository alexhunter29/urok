'use client';
import {useState} from 'react';
import {parseDuration} from '@/lib/model';
export default function DurationInput({label,minutes,onChange}:{label:string;minutes:number;onChange:(n:number)=>void}){
 const [text,setText]=useState(String(minutes));const value=parseDuration(text);
 return <label>{label}, минуты<input required inputMode="numeric" value={text} onChange={e=>{setText(e.target.value);const n=parseDuration(e.target.value);e.target.setCustomValidity(n===null?'Введите от 5 до 720 минут. Для часов добавьте «ч», например 1.5 ч.':'');if(n!==null)onChange(n)}} placeholder="Например, 45 или 1.5 ч"/><small className="duration-hint">{value===null?'Введите 5–720 минут. Часы указывайте явно: 1.5 ч или 1:30.':`${value} мин · ${Math.floor(value/60)} ч ${value%60} мин`}</small></label>
}
