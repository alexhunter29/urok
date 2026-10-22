'use client';
import {useEffect,useState} from 'react';
import {Check,Copy,Link2,RefreshCw,ShieldCheck,UserRoundCheck} from 'lucide-react';
import {toast} from 'sonner';

type State={state:'none'|'pending'|'connected';expires?:number;email?:string;connectedAt?:number;token?:string};
export default function FamilyAccess({studentId}:{studentId:string}){
 const [state,setState]=useState<State|null>(null),[busy,setBusy]=useState(false),[confirming,setConfirming]=useState(false);
 async function request(method:'POST'|'DELETE'){
  setBusy(true);
  try{
   const response=await fetch('/api/family/teacher',{method,headers:{'Content-Type':'application/json'},body:JSON.stringify({studentId})}),result=await response.json() as State&{error?:string};
   if(!response.ok)throw Error(result.error||'Не удалось обновить семейный доступ.');setState(result);setConfirming(false);return result;
  }catch(error){toast.error((error as Error).message)}finally{setBusy(false)}
 }
 useEffect(()=>{let current=true;fetch(`/api/family/teacher?studentId=${encodeURIComponent(studentId)}`).then(async response=>{const result=await response.json() as State&{error?:string};if(!response.ok)throw Error(result.error||'Не удалось загрузить семейный доступ.');if(current)setState(result)}).catch(error=>toast.error((error as Error).message));return()=>{current=false}},[studentId]);
 const inviteUrl=state?.token?`${location.origin}/family?invite=${state.token}`:'';
 async function copyInvite(){if(!inviteUrl)return;try{await navigator.clipboard.writeText(inviteUrl);toast.success('Ссылка для родителя скопирована')}catch{toast.error('Не удалось скопировать ссылку')}}
 return <section className="family-access-box">
  <div className="family-access-heading"><span><ShieldCheck size={19}/></span><div><b>Доступ для родителя</b><p>Один семейный кабинет может объединить нескольких детей.</p></div></div>
  {!state?<div className="family-access-loading">Проверяем доступ…</div>:state.state==='connected'?<>
   <div className="family-access-status connected"><UserRoundCheck size={18}/><span><b>Родитель подключён</b><small>{state.email}</small></span></div>
   {confirming?<div className="family-access-confirm"><p>Родитель потеряет доступ к этому ребёнку. Персональная ссылка ученика продолжит работать.</p><div><button className="secondary" onClick={()=>setConfirming(false)}>Оставить</button><button className="secondary danger" disabled={busy} onClick={()=>request('DELETE')}>Отозвать доступ</button></div></div>:<button className="text-button" onClick={()=>setConfirming(true)}>Отозвать семейный доступ</button>}
  </>:<>
   {state.state==='pending'&&!state.token&&<div className="family-access-status pending"><Link2 size={18}/><span><b>Приглашение ожидает</b><small>Ссылка скрыта после закрытия окна. Создайте новую, чтобы отправить её повторно.</small></span></div>}
   {state.token&&<><label>Ссылка-приглашение<input readOnly value={inviteUrl}/></label><div className="form-actions"><button className="primary" onClick={copyInvite}><Copy size={16}/>Копировать для родителя</button><span className="family-access-expiry"><Check size={14}/>Действует 7 дней</span></div></>}
   {!state.token&&<button className="secondary full" disabled={busy} onClick={()=>request('POST')}>{state.state==='pending'?<RefreshCw size={16}/>:<Link2 size={16}/>} {state.state==='pending'?'Создать новую ссылку':'Создать приглашение'}</button>}
  </>}
 </section>;
}
