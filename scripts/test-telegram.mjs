import assert from 'node:assert/strict';
import {DatabaseSync} from 'node:sqlite';
import {readFileSync,readdirSync} from 'node:fs';
import vm from 'node:vm';
import ts from 'typescript';
import {webcrypto} from 'node:crypto';
const sql=new DatabaseSync(':memory:');
for(const f of readdirSync('drizzle').filter(f=>f.endsWith('.sql')).sort())sql.exec(readFileSync('drizzle/'+f,'utf8'));
const db={prepare(query){let values=[];return {bind(...v){values=v;return this},async first(){return sql.prepare(query).get(...values)||null},async all(){return {results:sql.prepare(query).all(...values)}},async run(){const r=sql.prepare(query).run(...values);return {meta:{changes:Number(r.changes)}}}}},async batch(items){return Promise.all(items.map(s=>s.run()))}};
const calls=[];const context=vm.createContext({crypto:webcrypto,TextEncoder,TextDecoder,atob,btoa,URL,Date,Response,Request,AbortSignal,console,Uint8Array,fetch:async(url,options)=>{const method=url.split('/').at(-1),body=JSON.parse(options.body);calls.push({method,body});return Response.json({ok:true,result:method==='getMe'?{id:123456,is_bot:true,username:'UrokTestBot'}:method==='getWebhookInfo'?{url:''}:method==='sendMessage'?{message_id:42}:true})}});
const env={DB:db,TELEGRAM_ENCRYPTION_KEY:Buffer.alloc(32,7).toString('base64')};
const cache=new Map();
async function load(path){if(cache.has(path))return cache.get(path);if(path==='cloudflare:workers'){const mod=new vm.SyntheticModule(['env'],function(){this.setExport('env',env)},{context});cache.set(path,mod);return mod}const code=ts.transpileModule(readFileSync(path,'utf8'),{compilerOptions:{target:ts.ScriptTarget.ES2022,module:ts.ModuleKind.ESNext}}).outputText;const mod=new vm.SourceTextModule(code,{context,identifier:path});cache.set(path,mod);await mod.link(spec=>load(spec.startsWith('@/')?spec.slice(2)+'.ts':spec));return mod}
async function module(path){const m=await load(path);if(m.status!=='evaluated')await m.evaluate();return m.namespace}
const model=await module('lib/model.ts'),api=await module('app/api/telegram/route.ts'),student=await module('app/api/telegram/student/route.ts'),webhook=await module('app/api/telegram/webhook/route.ts'),lib=await module('lib/telegram.ts');
const d=model.demoData();d.students=d.students.slice(0,2);d.lessons=[];const future=new Date(Date.now()+3*3600000+30*60000).toISOString();d.lessons=[{id:'lesson',studentId:d.students[0].id,date:future.slice(0,10),start:future.slice(11,16),minutes:45,rate:1500,mode:'hour',status:'planned',paid:false,note:'PRIVATE'}];
sql.prepare('INSERT INTO workspaces(owner,data,revision) VALUES(?,?,0)').run('teacher',JSON.stringify(d));for(const s of d.students)sql.prepare('INSERT INTO shares VALUES(?,?,?)').run(s.token,'teacher',s.id);
const req=(body,owner='teacher',path='/api/telegram')=>new Request('https://test.example'+path,{method:'POST',headers:{origin:'https://test.example','content-type':'application/json',...(owner?{'oai-authenticated-user-id':owner}:{})},body:JSON.stringify(body)});
assert.equal((await api.POST(req({action:'send'},''))).status,401);
const token='123456:'+ 'a'.repeat(32);assert.equal((await api.POST(req({action:'connect',token}))).status,200);const bot=sql.prepare('SELECT * FROM telegram_accounts').get();assert.notEqual(bot.cipher,token);assert.equal(await lib.crypt(bot.cipher,true),token);assert.equal(calls.filter(c=>c.method==='setWebhook').length,1);
const status=await (await api.GET(new Request('https://test.example/api/telegram',{headers:{'oai-authenticated-user-id':'teacher'}}))).json();assert(!JSON.stringify(status).includes(bot.cipher));assert(!JSON.stringify(status).includes(bot.secret));
const link=await (await student.POST(req({action:'link',token:d.students[0].token},''))).json();const code=new URL(link.url).searchParams.get('start');const hookReq=(text,secret=bot.secret)=>new Request('https://test.example/api/telegram/webhook?hook='+bot.hook,{method:'POST',headers:{'X-Telegram-Bot-Api-Secret-Token':secret},body:JSON.stringify({message:{chat:{id:100,type:'private'},text}})});
assert.equal((await webhook.POST(hookReq('/start '+code,'wrong'))).status,403);await webhook.POST(hookReq('/start '+code));assert.equal(sql.prepare('SELECT active FROM telegram_links').get().active,1);await webhook.POST(hookReq('/start '+code));assert.equal(calls.filter(c=>c.method==='sendMessage').length,1);
const results=await Promise.all([lib.sendDue('teacher'),lib.sendDue('teacher')]);assert.equal(results.reduce((n,r)=>n+r.sent,0),1);assert.equal(calls.filter(c=>c.method==='sendMessage').length,2);assert(!JSON.stringify(calls).includes('PRIVATE'));
await webhook.POST(hookReq('/stop'));assert.equal(sql.prepare('SELECT active FROM telegram_links').get().active,0);
assert.equal((await student.POST(req({action:'link',token:'invalid'},''))).status,404);
console.log('PASS: migrations, owner auth, encrypted token, public status redaction, one-time subscription, webhook auth, concurrency deduplication, private note exclusion and unsubscribe. Telegram API mocked; no real messages sent.');
