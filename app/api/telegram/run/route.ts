import {database} from '@/lib/server';
import {runtime,sendDue,json} from '@/lib/telegram';
// For an external scheduler only. No scheduler is provisioned by this route.
export async function POST(req:Request){const key=runtime('TELEGRAM_RUN_KEY');if(!key||req.headers.get('authorization')!=='Bearer '+key)return json({},403);try{const bots=await database().prepare('SELECT owner FROM telegram_accounts WHERE enabled=1').all<{owner:string}>();const results=[];for(const bot of bots.results)results.push(await sendDue(bot.owner));return json({processed:results.length})}catch{return json({error:'Не удалось обработать напоминания'},503)}}
