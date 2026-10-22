'use client';
import {useEffect,useState,type Ref} from 'react';
import {CalendarDays,Clock3,ChevronLeft,ChevronRight} from 'lucide-react';
import {ru} from 'react-day-picker/locale';
import {Calendar} from '@/components/ui/calendar';
import {Popover,PopoverContent,PopoverTrigger} from '@/components/ui/popover';

type FieldProps={value:string;onChange:(event:{target:{value:string}})=>void;min?:string;max?:string;required?:boolean;disabled?:boolean;'aria-label'?:string;className?:string};
const parseDate=(value:string)=>/^\d{4}-\d{2}-\d{2}$/.test(value)?new Date(value+'T12:00:00'):undefined;
const key=(date:Date)=>`${date.getFullYear()}-${String(date.getMonth()+1).padStart(2,'0')}-${String(date.getDate()).padStart(2,'0')}`;
const format=(value:string)=>parseDate(value)?.toLocaleDateString('ru-RU',{day:'2-digit',month:'2-digit',year:'numeric'})||'Выберите дату';
const emit=(onChange:FieldProps['onChange'],value:string)=>onChange({target:{value}});
export function DateField({value,onChange,min,max,required,disabled,'aria-label':label,className}:FieldProps){
 const [open,setOpen]=useState(false),[month,setMonth]=useState<Date>(parseDate(value)||new Date());
 useEffect(()=>{if(open)setMonth(parseDate(value)||new Date())},[open,value]);
 return <Popover open={open} onOpenChange={setOpen}><PopoverTrigger asChild><button type="button" className={'form-picker-trigger '+(className||'')} aria-label={label||'Выбрать дату'} disabled={disabled}><span>{format(value)}</span><CalendarDays size={17}/></button></PopoverTrigger><PopoverContent className="form-picker-popup date-picker-popup" align="center" sideOffset={9} collisionPadding={12}><Calendar mode="single" locale={ru} month={month} onMonthChange={setMonth} selected={parseDate(value)} disabled={date=>!!(min&&key(date)<min||max&&key(date)>max)} onSelect={date=>{if(date){emit(onChange,key(date));setOpen(false)}}} showOutsideDays fixedWeeks/><div className="form-picker-footer"><span>{value?format(value):'Дата не выбрана'}</span><button type="button" onClick={()=>{const current=key(new Date());if((!min||current>=min)&&(!max||current<=max)){emit(onChange,current);setOpen(false)}}}>Сегодня</button></div></PopoverContent>{required&&<input className="form-picker-validation" tabIndex={-1} aria-hidden="true" required value={value} readOnly/>}</Popover>
}
export function MonthField({value,onChange,min,max,required,disabled,'aria-label':label,className}:FieldProps){
 const [open,setOpen]=useState(false),[year,setYear]=useState(Number(value?.slice(0,4))||new Date().getFullYear());
 useEffect(()=>{if(open)setYear(Number(value?.slice(0,4))||new Date().getFullYear())},[open,value]);
 const names=['Январь','Февраль','Март','Апрель','Май','Июнь','Июль','Август','Сентябрь','Октябрь','Ноябрь','Декабрь'];
 const display=value?new Date(value+'-01T12:00:00').toLocaleDateString('ru-RU',{month:'long',year:'numeric'}):'Выберите месяц';
 return <Popover open={open} onOpenChange={setOpen}><PopoverTrigger asChild><button type="button" className={'form-picker-trigger '+(className||'')} aria-label={label||'Выбрать месяц'} disabled={disabled}><span>{display}</span><CalendarDays size={17}/></button></PopoverTrigger><PopoverContent className="form-picker-popup month-picker-popup" align="center" sideOffset={9} collisionPadding={12}><div className="month-picker-nav"><button type="button" aria-label="Предыдущий год" onClick={()=>setYear(year-1)}><ChevronLeft size={18}/></button><strong>{year}</strong><button type="button" aria-label="Следующий год" onClick={()=>setYear(year+1)}><ChevronRight size={18}/></button></div><div className="month-picker-grid">{names.map((name,index)=>{const candidate=`${year}-${String(index+1).padStart(2,'0')}`;return <button type="button" key={name} className={value===candidate?'selected':''} disabled={!!(min&&candidate<min||max&&candidate>max)} onClick={()=>{emit(onChange,candidate);setOpen(false)}}>{name}</button>})}</div></PopoverContent>{required&&<input className="form-picker-validation" tabIndex={-1} aria-hidden="true" required value={value} readOnly/>}</Popover>
}
export function TimeField({value,onChange,required,disabled,'aria-label':label,className}:FieldProps){
 const [open,setOpen]=useState(false),[hour,setHour]=useState('10'),[minute,setMinute]=useState('00');
 useEffect(()=>{if(open){setHour(value?.slice(0,2)||'10');setMinute(value?.slice(3,5)||'00')}},[open,value]);
 const options=Array.from({length:24},(_,index)=>`${String(8+Math.floor(index/2)).padStart(2,'0')}:${index%2?'30':'00'}`);
 const apply=()=>{const h=Number(hour),m=Number(minute);if(Number.isInteger(h)&&h>=0&&h<=23&&Number.isInteger(m)&&m>=0&&m<=59){emit(onChange,`${String(h).padStart(2,'0')}:${String(m).padStart(2,'0')}`);setOpen(false)}};
 return <Popover open={open} onOpenChange={setOpen}><PopoverTrigger asChild><button type="button" className={'form-picker-trigger '+(className||'')} aria-label={label||'Выбрать время'} disabled={disabled}><span>{value||'Выберите время'}</span><Clock3 size={17}/></button></PopoverTrigger><PopoverContent className="form-picker-popup time-picker-popup" align="center" sideOffset={9} collisionPadding={12}><strong>Время начала</strong><div className="time-picker-custom"><label>Часы<input type="number" min="0" max="23" inputMode="numeric" value={hour} onChange={e=>setHour(e.target.value)} onKeyDown={e=>e.key==='Enter'&&(e.preventDefault(),apply())}/></label><span>:</span><label>Минуты<input type="number" min="0" max="59" inputMode="numeric" value={minute} onChange={e=>setMinute(e.target.value)} onKeyDown={e=>e.key==='Enter'&&(e.preventDefault(),apply())}/></label><button type="button" onClick={apply} disabled={!Number.isInteger(Number(hour))||Number(hour)<0||Number(hour)>23||!Number.isInteger(Number(minute))||Number(minute)<0||Number(minute)>59}>Готово</button></div><div className="time-picker-grid">{options.map(option=><button type="button" className={value===option?'selected':''} key={option} onClick={()=>{emit(onChange,option);setOpen(false)}}>{option}</button>)}</div></PopoverContent>{required&&<input className="form-picker-validation" tabIndex={-1} aria-hidden="true" required value={value} readOnly/>}</Popover>
}

import {Select,SelectContent,SelectItem,SelectTrigger,SelectValue} from '@/components/ui/select';
export function DropdownField({value,onChange,options,disabled,'aria-label':label,className,id,placeholder,'aria-invalid':invalid,'aria-describedby':describedBy,triggerRef}:{value:string;onChange:(event:{target:{value:string}})=>void;options:{value:string;label:string}[];disabled?:boolean;'aria-label'?:string;className?:string;id?:string;placeholder?:string;'aria-invalid'?:boolean;'aria-describedby'?:string;triggerRef?:Ref<HTMLButtonElement>}){
 return <Select value={value} onValueChange={next=>emit(onChange,next)} disabled={disabled}><SelectTrigger ref={triggerRef} id={id} aria-label={label} aria-invalid={invalid||undefined} aria-describedby={describedBy} className={'form-picker-trigger '+(className||'')}><SelectValue placeholder={placeholder}/></SelectTrigger><SelectContent>{options.map(option=><SelectItem key={option.value} value={option.value}>{option.label}</SelectItem>)}</SelectContent></Select>
}
