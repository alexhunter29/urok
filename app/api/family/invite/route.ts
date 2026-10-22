import {familyJson,invitePreview} from '@/lib/family';
export async function GET(req:Request){try{const preview=await invitePreview(new URL(req.url).searchParams.get('token'));return preview?familyJson(preview):familyJson({error:'Приглашение не найдено.'},404)}catch{return familyJson({error:'Не удалось проверить приглашение.'},503)}}
