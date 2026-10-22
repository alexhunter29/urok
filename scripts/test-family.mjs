import assert from 'node:assert/strict';
import {DatabaseSync} from 'node:sqlite';
import {readFileSync,readdirSync} from 'node:fs';
import vm from 'node:vm';
import ts from 'typescript';
import {webcrypto} from 'node:crypto';

const sql=new DatabaseSync(':memory:');
for(const file of readdirSync('drizzle').filter(file=>file.endsWith('.sql')).sort())sql.exec(readFileSync('drizzle/'+file,'utf8'));
const db={prepare(query){let values=[];return {bind(...input){values=input;return this},async first(){return sql.prepare(query).get(...values)||null},async all(){return {results:sql.prepare(query).all(...values)}},async run(){const result=sql.prepare(query).run(...values);return {meta:{changes:Number(result.changes)}}}}},async batch(items){sql.exec('BEGIN');try{const results=[];for(const item of items)results.push(await item.run());sql.exec('COMMIT');return results}catch(error){sql.exec('ROLLBACK');throw error}}};
const context=vm.createContext({crypto:webcrypto,TextEncoder,TextDecoder,URL,URLSearchParams,Date,Response,Request,Headers,console,setTimeout,clearTimeout});
const env={DB:db,FAMILY_AUTH_TEST_MODE:'1'};
const cache=new Map();
async function load(path){if(cache.has(path))return cache.get(path);if(path==='cloudflare:workers'){const module=new vm.SyntheticModule(['env'],function(){this.setExport('env',env)},{context});cache.set(path,module);return module}const code=ts.transpileModule(readFileSync(path,'utf8'),{compilerOptions:{target:ts.ScriptTarget.ES2022,module:ts.ModuleKind.ESNext}}).outputText,module=new vm.SourceTextModule(code,{context,identifier:path});cache.set(path,module);await module.link(specifier=>load(specifier.startsWith('@/')?specifier.slice(2)+'.ts':specifier));return module}
async function module(path){const loaded=await load(path);if(loaded.status!=='evaluated')await loaded.evaluate();return loaded.namespace}

const teacher=await module('app/api/family/teacher/route.ts');
const codeApi=await module('app/api/family/auth/code/route.ts');
const verifyApi=await module('app/api/family/auth/verify/route.ts');
const acceptApi=await module('app/api/family/accept/route.ts');
const familyApi=await module('app/api/family/route.ts');
const bookApi=await module('app/api/family/book/route.ts');
const studentApi=await module('app/api/student/route.ts');
const workspaceApi=await module('app/api/workspace/route.ts');
const origin='http://localhost',owner='teacher-family';
const studentOne={id:'child-one',name:'Алиса Семёнова',subject:'Английский',rate:1800,mode:'hour',minutes:60,color:0,meeting:'https://example.com/a',materials:'',token:'a'.repeat(64),privateNote:'PRIVATE_STUDENT_NOTE',shareFinance:true};
const studentTwo={...studentOne,id:'child-two',name:'Миша Семёнов',subject:'Математика',color:1,token:'b'.repeat(64),shareFinance:false};
const studentThree={...studentOne,id:'child-three',name:'Лиза Семёнова',subject:'Русский язык',color:2,token:'c'.repeat(64)};
const data={demo:false,profile:{name:'Анна Учитель',practice:'Студия Анны',subject:'',email:'',phone:'',bio:'',rate:1800,mode:'hour',minutes:60},students:[studentOne,studentTwo,studentThree],lessons:[{id:'done-one',studentId:studentOne.id,date:'2026-10-01',start:'12:00',minutes:60,actualMinutes:60,rate:1800,mode:'hour',status:'done',paid:false,note:'PRIVATE_NOTE'}],payments:[],slots:[{id:'slot-one',date:'2099-10-10',start:'11:00',minutes:60}]};
sql.prepare('INSERT INTO workspaces(owner,data,revision) VALUES(?,?,0)').run(owner,JSON.stringify(data));
sql.prepare('INSERT INTO shares(token,owner,student_id) VALUES(?,?,?)').run(studentOne.token,owner,studentOne.id);
sql.prepare('INSERT INTO shares(token,owner,student_id) VALUES(?,?,?)').run(studentTwo.token,owner,studentTwo.id);
sql.prepare('INSERT INTO shares(token,owner,student_id) VALUES(?,?,?)').run(studentThree.token,owner,studentThree.id);

const make=(path,method='GET',body,headers={})=>new Request(origin+path,{method,headers:{origin,'Content-Type':'application/json',...headers},...(body===undefined?{}:{body:JSON.stringify(body)})});
const teacherRequest=(path,method='GET',body)=>make(path,method,body,{'oai-authenticated-user-id':owner});
async function invite(studentId){const response=await teacher.POST(teacherRequest('/api/family/teacher','POST',{studentId})),result=await response.json();assert.equal(response.status,200,JSON.stringify(result));assert.equal(result.token.length,64);return result.token}
async function requestCode(email,inviteToken){const response=await codeApi.POST(make('/api/family/auth/code','POST',{email,inviteToken})),result=await response.json();assert.equal(response.status,200,JSON.stringify(result));assert.match(result.devCode,/^\d{6}$/);return result.devCode}
async function verify(email,code,inviteToken){const response=await verifyApi.POST(make('/api/family/auth/verify','POST',{email,code,inviteToken})),result=await response.json();assert.equal(response.status,200,JSON.stringify(result));const cookie=response.headers.get('set-cookie');assert(cookie?.includes('urok_family_session='));return cookie.split(';')[0]}

const inviteOne=await invite(studentOne.id),email='mother@example.com',code=await requestCode(email,inviteOne);
const wrongCode=code==='000000'?'111111':'000000';let wrong=await verifyApi.POST(make('/api/family/auth/verify','POST',{email,code:wrongCode,inviteToken:inviteOne}));assert.equal(wrong.status,400);
const cookie=await verify(email,code,inviteOne);
let response=await familyApi.GET(make('/api/family','GET',undefined,{cookie})),family=await response.json();assert.equal(response.status,200);assert.deepEqual(family.children.map(child=>child.id),[studentOne.id]);assert.equal(family.finance.totalDue,1800);assert(!JSON.stringify(family).includes('PRIVATE_NOTE'));

response=await acceptApi.POST(make('/api/family/accept','POST',{inviteToken:inviteOne},{cookie}));assert.equal(response.status,410,'Consumed invitation must not be reusable');
const inviteTwo=await invite(studentTwo.id);response=await acceptApi.POST(make('/api/family/accept','POST',{inviteToken:inviteTwo},{cookie}));assert.equal(response.status,200,await response.text());
family=await (await familyApi.GET(make('/api/family','GET',undefined,{cookie}))).json();assert.deepEqual(family.children.map(child=>child.id),[studentOne.id,studentTwo.id]);assert.equal(family.finance.children.length,1,'Hidden child finances must not appear in aggregate');assert.equal(family.finance.totalDue,1800);

response=await bookApi.POST(make('/api/family/book','POST',{studentId:studentTwo.id,slotId:'slot-one'},{cookie}));family=await response.json();assert.equal(response.status,200,JSON.stringify(family));assert(family.children.find(child=>child.id===studentTwo.id).view.lessons.some(lesson=>lesson.booked));

response=await teacher.DELETE(teacherRequest('/api/family/teacher','DELETE',{studentId:studentOne.id}));assert.equal(response.status,200);family=await (await familyApi.GET(make('/api/family','GET',undefined,{cookie}))).json();assert.deepEqual(family.children.map(child=>child.id),[studentTwo.id]);
response=await studentApi.GET(make('/api/student?token='+studentOne.token));assert.equal(response.status,200,'Revoking family access must not revoke the public student link');
const publicBody=JSON.stringify(await response.json());assert(!publicBody.includes('PRIVATE_NOTE'));assert(!publicBody.includes('PRIVATE_STUDENT_NOTE'));assert(!JSON.stringify(family).includes('PRIVATE_STUDENT_NOTE'));

response=await teacher.GET(teacherRequest('/api/family/teacher?studentId='+studentTwo.id));assert.equal(response.status,200);assert.equal((await response.json()).state,'connected');
response=await teacher.POST(teacherRequest('/api/family/teacher','POST',{studentId:studentTwo.id}));assert.equal(response.status,409,'A connected child cannot receive another invite before revocation');

let inviteThree=await invite(studentThree.id);sql.prepare("UPDATE guardian_invites SET expires=? WHERE owner=? AND student_id=? AND status='pending'").run(Date.now()-1,owner,studentThree.id);response=await acceptApi.POST(make('/api/family/accept','POST',{inviteToken:inviteThree},{cookie}));assert.equal(response.status,410,'Expired invite must be rejected');
inviteThree=await invite(studentThree.id);response=await teacher.DELETE(teacherRequest('/api/family/teacher','DELETE',{studentId:studentThree.id}));assert.equal(response.status,200);response=await acceptApi.POST(make('/api/family/accept','POST',{inviteToken:inviteThree},{cookie}));assert.equal(response.status,410,'Revoked invite must be rejected');
inviteThree=await invite(studentThree.id);const rivalEmail='other-parent@example.com',rivalCode=await requestCode(rivalEmail,inviteThree);response=await acceptApi.POST(make('/api/family/accept','POST',{inviteToken:inviteThree},{cookie}));assert.equal(response.status,200);response=await verifyApi.POST(make('/api/family/auth/verify','POST',{email:rivalEmail,code:rivalCode,inviteToken:inviteThree}));assert.equal(response.status,403,'Another email cannot claim a child after the invite was accepted');

const attemptsEmail='attempts@example.com',attemptsId='guardian-attempts';sql.prepare('INSERT INTO guardian_accounts(id,email,owner,created) VALUES(?,?,?,?)').run(attemptsId,attemptsEmail,owner,Date.now());const attemptsCode=await requestCode(attemptsEmail);for(let index=0;index<5;index++){const invalid=attemptsCode==='000000'?'111111':'000000';response=await verifyApi.POST(make('/api/family/auth/verify','POST',{email:attemptsEmail,code:invalid}));assert.equal(response.status,400)}response=await verifyApi.POST(make('/api/family/auth/verify','POST',{email:attemptsEmail,code:attemptsCode}));assert.equal(response.status,410,'A code must lock after five failed attempts');
const limitedEmail='limited@example.com',limitedId='guardian-limited';sql.prepare('INSERT INTO guardian_accounts(id,email,owner,created) VALUES(?,?,?,?)').run(limitedId,limitedEmail,owner,Date.now());for(let index=0;index<3;index++)await requestCode(limitedEmail);response=await codeApi.POST(make('/api/family/auth/code','POST',{email:limitedEmail}));assert.equal(response.status,429,'Only three code requests are allowed per 15 minutes');sql.prepare('UPDATE guardian_login_codes SET expires=? WHERE email=?').run(Date.now()-1,limitedEmail);response=await verifyApi.POST(make('/api/family/auth/verify','POST',{email:limitedEmail,code:'000000'}));assert.equal(response.status,410,'Expired login code must be rejected');

const workspaceResponse=await workspaceApi.GET(teacherRequest('/api/workspace')),workspace=await workspaceResponse.json();const withoutThird={...workspace.data,students:workspace.data.students.filter(student=>student.id!==studentThree.id)};response=await workspaceApi.PUT(teacherRequest('/api/workspace','PUT',{data:withoutThird,revision:workspace.revision}));assert.equal(response.status,200,await response.text());assert.equal(sql.prepare('SELECT COUNT(*) AS count FROM guardian_students WHERE owner=? AND student_id=?').get(owner,studentThree.id).count,0,'Deleting a student must remove family access');
console.log('PASS: guardian invite, OTP, session, second child, privacy, finance filtering, booking, revocation and legacy public link.');
