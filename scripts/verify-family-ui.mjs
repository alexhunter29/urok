import {mkdirSync,writeFileSync} from 'node:fs';
import path from 'node:path';

const port=Number(process.argv[2]||9222),output=process.argv[3]||'.artifacts';
mkdirSync(output,{recursive:true});
const pages=await (await fetch(`http://127.0.0.1:${port}/json/list`)).json(),target=pages.find(page=>page.type==='page');
if(!target)throw Error('Chrome page target was not found');
const socket=new WebSocket(target.webSocketDebuggerUrl);await new Promise((resolve,reject)=>{socket.addEventListener('open',resolve,{once:true});socket.addEventListener('error',reject,{once:true})});
let id=0;const pending=new Map();socket.addEventListener('message',event=>{const message=JSON.parse(event.data);if(!message.id)return;const callback=pending.get(message.id);if(!callback)return;pending.delete(message.id);message.error?callback.reject(Error(message.error.message)):callback.resolve(message.result)});
const send=(method,params={})=>new Promise((resolve,reject)=>{const next=++id;pending.set(next,{resolve,reject});socket.send(JSON.stringify({id:next,method,params}))});
async function evaluate(expression){const result=await send('Runtime.evaluate',{expression,awaitPromise:true,returnByValue:true});if(result.exceptionDetails)throw Error(result.exceptionDetails.text);return result.result.value}
async function ready(){for(let attempt=0;attempt<100;attempt++){if(await evaluate('document.readyState')==='complete')return;await new Promise(resolve=>setTimeout(resolve,100))}throw Error('Page did not finish loading')}
async function navigate(url){await send('Page.navigate',{url});await ready();await new Promise(resolve=>setTimeout(resolve,500))}
async function capture(name,width,height){await send('Emulation.setDeviceMetricsOverride',{width,height,deviceScaleFactor:1,mobile:width<600});await send('Page.reload',{ignoreCache:true});await ready();for(let attempt=0;attempt<60;attempt++){if((await evaluate('document.body.innerText')).includes('Добрый день'))break;await new Promise(resolve=>setTimeout(resolve,150))}await new Promise(resolve=>setTimeout(resolve,300));const result=await send('Page.captureScreenshot',{format:'png',captureBeyondViewport:false});writeFileSync(path.join(output,name),Buffer.from(result.data,'base64'))}

await send('Page.enable');await send('Runtime.enable');
await navigate('http://127.0.0.1:3000/signin-with-chatgpt?return_to=/');
const workspace=await evaluate(`fetch('/api/workspace').then(async response=>({status:response.status,body:await response.json()}))`);
if(workspace.status!==200||!workspace.body.data.students.length)throw Error('Teacher workspace did not load');
const studentId=workspace.body.data.students[0].id;
await evaluate(`fetch('/api/family/teacher',{method:'DELETE',headers:{'Content-Type':'application/json'},body:JSON.stringify({studentId:${JSON.stringify(studentId)}})})`);
const invite=await evaluate(`fetch('/api/family/teacher',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({studentId:${JSON.stringify(studentId)}})}).then(async response=>({status:response.status,body:await response.json()}))`);
if(invite.status!==200)throw Error(JSON.stringify(invite.body));
const email=`family-ui-${Date.now()}@example.com`;
const code=await evaluate(`fetch('/api/family/auth/code',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({email:${JSON.stringify(email)},inviteToken:${JSON.stringify(invite.body.token)}})}).then(async response=>({status:response.status,body:await response.json()}))`);
if(code.status!==200||!code.body.devCode)throw Error(JSON.stringify(code.body));
const verified=await evaluate(`fetch('/api/family/auth/verify',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({email:${JSON.stringify(email)},code:${JSON.stringify(code.body.devCode)},inviteToken:${JSON.stringify(invite.body.token)}})}).then(async response=>({status:response.status,body:await response.json()}))`);
if(verified.status!==200)throw Error(JSON.stringify(verified.body));
await navigate('http://127.0.0.1:3000/family');
const text=await evaluate('document.body.innerText');if(!text.includes('Добрый день')||!text.includes(workspace.body.data.students[0].name))throw Error('Family dashboard content was not rendered');
await capture('family-desktop.png',1280,900);await capture('family-mobile.png',375,812);
const overflow=await evaluate('document.documentElement.scrollWidth > document.documentElement.clientWidth');if(overflow)throw Error('Family dashboard has horizontal overflow at 375px');
console.log(JSON.stringify({ok:true,email,student:workspace.body.data.students[0].name,desktop:path.join(output,'family-desktop.png'),mobile:path.join(output,'family-mobile.png')}));
socket.close();
