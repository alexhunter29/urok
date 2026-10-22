import type {InvoiceTemplate,Student,Data} from './model';
import {money,statement} from './model';

export const builtInTemplates:InvoiceTemplate[]=[
 {id:'family',name:'Семейный счёт',title:'Счёт за {период}',intro:'Занятия и расчёт по каждому ученику.',footer:'Аванс хранится отдельно у каждого ученика. Отменённые и перенесённые занятия показаны без начисления.',showLessons:true,showBalances:true,showSummary:true},
 {id:'individual',name:'Счёт ученику',title:'Занятия за {период}',intro:'Здравствуйте, {получатель}! Ниже — занятия за выбранный период.',footer:'Спасибо!',showLessons:true,showBalances:true,showSummary:true},
 {id:'short',name:'Краткое сообщение',title:'Оплата занятий · {период}',intro:'Здравствуйте, {получатель}! Отправляю сумму за занятия.',footer:'Спасибо!',showLessons:false,showBalances:false,showSummary:true},
 {id:'report',name:'Подробный отчёт',title:'Отчёт по занятиям · {период}',intro:'Ученики: {ученики}. Ниже указаны проведённые, запланированные, отменённые и перенесённые занятия.',footer:'Сумма к оплате рассчитана по условиям каждого занятия.',showLessons:true,showBalances:true,showSummary:true},
 {id:'reminder',name:'Напоминание об оплате',title:'Напоминание · {период}',intro:'Здравствуйте, {получатель}! По занятиям за {период} к оплате {сумма}.',footer:'Если оплата уже отправлена, пожалуйста, сообщите преподавателю.',showLessons:false,showBalances:false,showSummary:false},
];
export function fillTemplate(value:string,data:Data,students:Student[],month:string){
 const period=new Date(month+'-01T12:00:00').toLocaleDateString('ru-RU',{month:'long',year:'numeric'});
 const due=students.reduce((n,s)=>n+statement(data,s.id,month).due,0);
 const replacements:Record<string,string>={'{период}':period,'{получатель}':students.length===1?(students[0].parentName||students[0].name):'родители','{ученики}':students.map(s=>s.name).join(', '),'{преподаватель}':data.profile?.name||'Преподаватель','{сумма}':money(due)};
 return value.replace(/\{(?:период|получатель|ученики|преподаватель|сумма)\}/g,match=>replacements[match]);
}
