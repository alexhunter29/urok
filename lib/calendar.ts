// RFC 5545: UTC dates, escaped TEXT, CRLF and UTF-8 line folding.
export type CalendarLesson={date:string;start:string;minutes:number};
const escapeText=(s:string)=>s.replace(/\\/g,'\\\\').replace(/\r\n|\r|\n/g,'\\n').replace(/;/g,'\\;').replace(/,/g,'\\,');
const stamp=(d:Date)=>d.toISOString().replace(/[-:]/g,'').replace(/\.\d{3}Z$/,'Z');
function fold(line:string){let result='',length=0;const enc=new TextEncoder();for(const ch of line){const bytes=enc.encode(ch).length;if(length+bytes>75){result+='\r\n ';length=1}result+=ch;length+=bytes}return result}
export function calendarEvent(lesson:CalendarLesson,subject:string,meeting:string,uid:string,now=new Date()){
 const start=new Date(lesson.date+'T'+lesson.start+':00+03:00'),end=new Date(start.getTime()+lesson.minutes*60000);
 if(!Number.isFinite(start.getTime())||!Number.isInteger(lesson.minutes)||lesson.minutes<5||lesson.minutes>720)throw Error('Некорректное время занятия');
 const title=subject?'Занятие · '+subject:'Занятие';
 const description='Проверьте актуальное время на странице ученика. Этот файл не обновляется автоматически.'+(meeting?'\nСсылка на встречу: '+meeting:'');
 return ['BEGIN:VCALENDAR','VERSION:2.0','PRODID:-//Urok//Lessons//RU','CALSCALE:GREGORIAN','BEGIN:VEVENT','UID:'+escapeText(uid),'DTSTAMP:'+stamp(now),'DTSTART:'+stamp(start),'DTEND:'+stamp(end),'SUMMARY:'+escapeText(title),'DESCRIPTION:'+escapeText(description),'BEGIN:VALARM','ACTION:DISPLAY','TRIGGER:-PT30M','DESCRIPTION:'+escapeText(title),'END:VALARM','END:VEVENT','END:VCALENDAR'].map(fold).join('\r\n')+'\r\n';
}
