'use client';
import {useEffect,useMemo,useState} from 'react';
import {BookOpen,CalendarDays,Check,ChevronRight,ClipboardCheck,Clock3,Home,LogOut,Mail,Menu,RefreshCw,ShieldCheck,Users,Wallet,X} from 'lucide-react';
import StudentPortal from '@/components/student-portal';
import {endTime,money} from '@/lib/model';
import type {FamilyView} from '@/lib/family';

type Preview={studentName:string;teacherName:string;status:string;expires:number};
type JsonError={error?:string};
async function json<T>(url:string,options?:RequestInit){const response=await fetch(url,options),result=await response.json() as T&JsonError;if(!response.ok)throw Object.assign(Error(result.error||'Не удалось выполнить запрос.'),{status:response.status});return result}
const post=<T,>(url:string,body:unknown)=>json<T>(url,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(body)});
export default function FamilyPortal(){
 const [loading,setLoading]=useState(true),[family,setFamily]=useState<FamilyView|null>(null),[preview,setPreview]=useState<Preview|null>(null),[invite,setInvite]=useState(()=>typeof window==='undefined'?'':new URLSearchParams(location.search).get('invite')||'');
 const [email,setEmail]=useState(''),[code,setCode]=useState(''),[devCode,setDevCode]=useState(''),[step,setStep]=useState<'email'|'code'>('email'),[busy,setBusy]=useState(false),[error,setError]=useState(''),[activeId,setActiveId]=useState('');
 async function load(){const result=await json<FamilyView>('/api/family');setFamily(result);setActiveId(current=>result.children.some(child=>child.id===current)?current:result.children[0]?.id||'');return result}
 useEffect(()=>{let current=true;Promise.allSettled([json<FamilyView>('/api/family'),invite?json<Preview>('/api/family/invite?token='+encodeURIComponent(invite)):Promise.resolve(null)]).then(results=>{if(!current)return;if(results[0].status==='fulfilled'){setFamily(results[0].value);setActiveId(results[0].value.children[0]?.id||'')}else if((results[0].reason as {status?:number}).status!==401)setError((results[0].reason as Error).message);if(results[1].status==='fulfilled')setPreview(results[1].value);setLoading(false)});return()=>{current=false}},[invite]);
 async function requestCode(event:React.FormEvent){event.preventDefault();setBusy(true);setError('');try{const result=await post<{ok:true;devCode?:string}>('/api/family/auth/code',{email,inviteToken:invite});setDevCode(result.devCode||'');setStep('code')}catch(e){setError((e as Error).message)}finally{setBusy(false)}}
 async function verify(event:React.FormEvent){event.preventDefault();setBusy(true);setError('');try{await post<{ok:true}>('/api/family/auth/verify',{email,code,inviteToken:invite});await load();history.replaceState(null,'','/family');setInvite('');setPreview(null)}catch(e){setError((e as Error).message)}finally{setBusy(false)}}
 async function accept(){setBusy(true);setError('');try{await post<{ok:true}>('/api/family/accept',{inviteToken:invite});await load();history.replaceState(null,'','/family');setInvite('');setPreview(null)}catch(e){setError((e as Error).message)}finally{setBusy(false)}}
 async function logout(){setBusy(true);try{await post<{ok:true}>('/api/family/auth/logout',{});setFamily(null);setStep('email');setCode('');setDevCode('')}catch(e){setError((e as Error).message)}finally{setBusy(false)}}
 const active=family?.children.find(child=>child.id===activeId)||family?.children[0];
 const grouped=useMemo(()=>family?.upcoming.reduce<Record<string,FamilyView['upcoming']>>((all,item)=>{(all[item.date]??=[]).push(item);return all},{}),[family]);
 async function refreshChild(){const updated=await load(),child=updated.children.find(item=>item.id===activeId)||updated.children[0];if(!child)throw Error('Ребёнок не найден.');return child.view}
 async function bookChild(slotId:string){if(!active)throw Error('Выберите ребёнка.');const updated=await post<FamilyView>('/api/family/book',{studentId:active.id,slotId});setFamily(updated);return updated.children.find(item=>item.id===active.id)!.view}
 function updateActive(view:NonNullable<typeof active>['view']){setFamily(current=>current?{...current,children:current.children.map(child=>child.id===active?.id?{...child,view}:child)}:current)}
 if(loading)return <FamilyShell><div className="family-loading"><RefreshCw className="family-spin"/><b>Собираем семейный кабинет…</b></div></FamilyShell>;
 if(!family)return <FamilyShell><main className="family-auth"><div className="family-auth-copy"><span className="family-kicker">СЕМЕЙНЫЙ ДОСТУП</span><h1>{preview?`Добавьте ${preview.studentName} в семейный кабинет`:'Все занятия детей — в одном месте'}</h1><p>{preview?`${preview.teacherName} пригласил вас следить за расписанием, заданиями и оплатой.`:'Войдите по email, который использовали при первом приглашении.'}</p><div className="family-trust"><ShieldCheck size={18}/><span>Без пароля. Доступ можно отозвать у преподавателя.</span></div></div><section className="family-auth-form"><div className="family-step">{step==='email'?'1':'2'} <span>из 2</span></div>{step==='email'?<form onSubmit={requestCode}><label>Email<input required type="email" autoComplete="email" value={email} onChange={event=>setEmail(event.target.value)} placeholder="name@example.com"/></label><button className="primary full" disabled={busy}>{busy?'Проверяем…':'Получить код'}<ChevronRight size={17}/></button></form>:<form onSubmit={verify}><button type="button" className="family-back" onClick={()=>{setStep('email');setCode('');setError('')}}>← Изменить email</button><label>Код из письма<input required inputMode="numeric" autoComplete="one-time-code" pattern="[0-9]{6}" maxLength={6} value={code} onChange={event=>setCode(event.target.value.replace(/\D/g,'').slice(0,6))} placeholder="000000"/></label>{devCode&&<button type="button" className="family-dev-code" onClick={()=>setCode(devCode)}><span>Локальный тестовый код</span><b>{devCode}</b><small>Нажмите, чтобы подставить</small></button>}<button className="primary full" disabled={busy||code.length!==6}>{busy?'Входим…':'Войти в кабинет'}<Check size={17}/></button></form>}{error&&<p className="family-error" role="alert">{error}</p>}</section></main></FamilyShell>;
 return <FamilyShell email={family.email} onLogout={logout} busy={busy} childrenCount={family.children.length}>
  <main className="family-home">
   {invite&&preview?.status==='pending'&&<section className="family-invite-banner"><div><span>Новое приглашение</span><b>Добавить {preview.studentName} в ваш кабинет?</b></div><button className="primary" disabled={busy} onClick={accept}>{busy?'Добавляем…':'Добавить ребёнка'}</button></section>}
   {error&&<p className="family-error" role="alert">{error}</p>}
   <section className="family-welcome" id="family-overview"><div><span className="family-kicker">СЕМЕЙНЫЙ КАБИНЕТ</span><h1>Добрый день<span>.</span></h1><p>{family.children.length===1?'Здесь собраны расписание, задания и оплата вашего ребёнка.':`${family.children.length} ребёнка · расписание, задания и оплата в одном месте.`}</p></div><div className="family-finance"><span>К оплате по семье</span><strong>{money(family.finance.totalDue)}</strong><small>{family.finance.totalCredit?`Аванс ${money(family.finance.totalCredit)}`:'Только разрешённые преподавателем данные'}</small></div></section>
   <div className="family-overview">
    <section className="family-upcoming" id="family-schedule"><div className="family-section-title"><div><span className="family-kicker">БЛИЖАЙШЕЕ</span><h2>Занятия семьи</h2></div><span>{family.upcoming.length}</span></div>{family.upcoming.length?Object.entries(grouped||{}).slice(0,4).map(([date,items])=><div className="family-day" key={date}><time>{new Date(date+'T12:00').toLocaleDateString('ru-RU',{weekday:'long',day:'numeric',month:'long'})}</time>{items.map((item,index)=><button key={item.studentId+item.start+index} onClick={()=>setActiveId(item.studentId)}><i className={'c'+item.color}>{item.studentName.slice(0,1)}</i><span><b>{item.studentName}</b><small>{item.subject||'Занятие'}</small></span><strong>{item.start}–{endTime({start:item.start,minutes:item.minutes,status:'planned'})}</strong></button>)}</div>):<div className="family-empty"><CalendarDays size={24}/><b>Занятий пока нет</b><p>Когда преподаватель добавит расписание, оно появится здесь.</p></div>}</section>
    <aside className="family-children"><div className="family-section-title"><div><span className="family-kicker">ДЕТИ</span><h2>Баланс отдельно</h2></div><Users size={20}/></div>{family.children.map(child=>{const finance=family.finance.children.find(item=>item.studentId===child.id);return <button className={child.id===active?.id?'active':''} onClick={()=>setActiveId(child.id)} key={child.id}><span className={'family-child-avatar c'+child.view.student.color}>{child.view.student.name.slice(0,1)}</span><span><b>{child.view.student.name}</b><small>{child.view.student.subject||'Занятия'}</small></span>{finance&&<strong>{finance.credit?`Аванс ${money(finance.credit)}`:money(finance.due)}</strong>}<ChevronRight size={16}/></button>})}</aside>
   </div>
   {active&&<section className="family-detail" id="family-child"><div className="family-detail-heading"><div><span className={'family-child-avatar c'+active.view.student.color}>{active.view.student.name.slice(0,1)}</span><div><span className="family-kicker">ВЫБРАННЫЙ РЕБЁНОК</span><h2>{active.view.student.name}</h2></div></div><span><Clock3 size={15}/>Москва, UTC+3</span></div><StudentPortal key={active.id} data={active.view} onUpdate={updateActive} loadView={refreshChild} bookView={bookChild} embedded showTelegram={false}/></section>}
  </main>
 </FamilyShell>;
}
const familyNavigation=[
 {href:'#family-overview',label:'Главная',icon:Home},
 {href:'#family-schedule',label:'Расписание',icon:CalendarDays},
 {href:'#family-child',label:'Задания',icon:ClipboardCheck},
 {href:'#family-child',label:'Оплата',icon:Wallet},
];
function FamilyShell({children,email,onLogout,busy,childrenCount=0}:{children:React.ReactNode;email?:string;onLogout?:()=>void;busy?:boolean;childrenCount?:number}){
 const [menuOpen,setMenuOpen]=useState(false);
 if(!email)return <div className="family-page"><header className="family-header"><a href="/family" className="family-logo"><span><BookOpen size={19}/></span>урок<i>.</i></a><span className="family-public-label">Кабинет родителя</span></header>{children}</div>;
 return <div className="family-dashboard">
  <aside className={'family-sidebar '+(menuOpen?'open':'')}>
   <div className="family-sidebar-brand"><a href="/family" className="family-logo"><span><BookOpen size={21}/></span><b>урок<i>.</i></b></a><button type="button" onClick={()=>setMenuOpen(false)} aria-label="Закрыть меню"><X size={21}/></button></div>
   <div className="family-workspace"><span><Users size={18}/></span><div><b>Семья</b><small>{childrenCount} {childrenCount===1?'ребёнок':'детей'}</small></div></div>
   <nav className="family-nav" aria-label="Навигация семейного кабинета"><span>РАЗДЕЛЫ</span>{familyNavigation.map(({href,label,icon:Icon},index)=><a href={href} className={index===0?'active':''} key={label} onClick={()=>setMenuOpen(false)}><Icon size={18}/><b>{label}</b></a>)}</nav>
   <div className="family-sidebar-note"><ShieldCheck size={19}/><b>Доступ защищён</b><p>Вы видите только данные, которыми поделился преподаватель.</p></div>
   <div className="family-sidebar-account"><span><Mail size={16}/></span><div><b>Родитель</b><small>{email}</small></div><button onClick={onLogout} disabled={busy} aria-label="Выйти" title="Выйти"><LogOut size={17}/></button></div>
  </aside>
  {menuOpen&&<button className="family-sidebar-backdrop" aria-label="Закрыть меню" onClick={()=>setMenuOpen(false)}/>} 
  <section className="family-dashboard-main">
   <header className="family-dashboard-topbar"><button className="family-menu-button" type="button" onClick={()=>setMenuOpen(true)} aria-label="Открыть меню"><Menu size={21}/></button><div className="family-breadcrumb"><span>Семья</span><i>/</i><b>Обзор</b></div><div className="family-timezone"><Clock3 size={14}/><span>Москва, UTC+3</span></div></header>
   {children}
   <nav className="family-mobile-nav" aria-label="Мобильная навигация">{familyNavigation.map(({href,label,icon:Icon},index)=><a href={href} className={index===0?'active':''} key={label}><Icon size={19}/><span>{label}</span></a>)}</nav>
  </section>
 </div>
}
