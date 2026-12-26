const {test}=require('node:test')
const assert=require('node:assert/strict')
const fs=require('node:fs')
const {PGlite}=require('@electric-sql/pglite')
const hub=require('../api/hub')
const {validate,grade,googleUser}=hub.testing
const bank=require('../private-build/free.json')
const free=require('../free.cjs')
const ids=Array.from({length:125},(_,i)=>free.paper+':'+i)
const run='11111111-1111-4111-8111-111111111111'
test('public allowlist and protected bundles',()=>{
 assert.deepEqual(fs.readdirSync('public').sort(),['SOURCE_CREDITS.txt','fonts','hap-decoder.js','index.html','login.js','motion.css','studio.css','three.min.js'].sort())
 for(const tier of ['free','paid']){
  const source=require('node:zlib').gunzipSync(fs.readFileSync('private-build/'+tier+'.js.gz')).toString()
  const data=name=>JSON.parse(source.split('\n').find(l=>l.startsWith('const '+name+'=')).slice(name.length+7,-1))
  const papers=data('EXAMS'),chapters=data('CHAPTERS')
  const rows=[...Object.values(papers).flatMap(x=>x.questions),...chapters.flatMap(c=>c.quiz||[]),...data('REVISION16').chapters.flatMap(c=>c.quiz||[]),...data('FREE_QUESTIONS').map(r=>r.q),...Object.values(data('LABS')).flat(),...data('CLASS_QUIZ').filter(Boolean)]
  if(tier==='free'){
   // The grading bank must match the delivered questions exactly.
   assert.deepEqual(rows.map(q=>q.qid).sort(),Object.keys(bank).sort())
   assert.equal(papers[free.paper].questions.length,125)
   for(const [k,x] of Object.entries(papers))if(k!==free.paper)assert.ok(x.locked&&!x.questions.length,k)
   for(const c of chapters)if(!free.chapters.includes(c.id))assert.ok(!c.html&&!c.quiz?.length&&!c.review,c.id)
   for(const unit of ['u1','u2','u3','u4'])assert.ok(chapters.some(c=>c.unit===unit&&c.html&&c.quiz?.length),unit)
   assert.equal(data('COMPOUNDS').length,25)
   assert.equal(Object.keys(data('DRUG_NOTES')).length,25)
   const open=new Set(free.classes.flatMap(i=>data('PHARMA').cats[i].ids))
   assert.equal(data('PHARMA').cats.flatMap(c=>c.ids).filter(i=>!open.has(i)).length,0)
   for(const o of data('PHARMA').items)assert.ok(open.has(o.id)?o.text:o.locked&&!o.text&&!o.drugs.length,o.title)
   assert.ok(data('FREE_QUESTIONS').filter(r=>r.daily).length>=300)
   assert.ok(data('FREE_QUESTIONS').every(r=>+papers[r.k].title.match(/20\d\d/)[0]<2024))
   for(const lab of ['const organs=','const pairs=','const plants=','const trips=','const HAP=','const HAP_DATA='])assert.ok(!source.includes(lab),lab)
  }else{
   assert.ok(rows.length>7000)
  }
  for(const q of rows)for(const prop of ['a','answer','printed','tip','ref','explanation','oid'])assert.ok(!Object.hasOwn(q,prop),q.qid+' '+prop)
  assert.ok(!data('GPAT_MAP').fix&&!data('GPAT_MAP').nta)
 }
})
test('cannot request paid keys, forged papers, or invalid choices',()=>{
 for(const body of [{id:'pyq2026:0',choice:1},{id:'pyq2025:0',choice:1},{id:'chapter:c3:0',choice:'a'},{id:'lab:body:0',choice:0},{id:'__proto__',choice:2},{id:ids[0],choice:99}]){
  assert.throws(()=>validate(bank,'check',body,false))
 }
 assert.throws(()=>validate(bank,'start',{paper:'custom',ids},false))
 assert.throws(()=>validate(bank,'start',{paper:free.paper,ids:ids.slice(1)},false))
 const answers={0:bank[ids[0]].feedback.answer}
 const submission=validate(bank,'submit',{run,ids,paper:free.paper,answers},false)
 const result=grade(bank,'submit',submission)
 assert.equal(result.score,4)
 assert.deepEqual(Object.keys(result.feedback),['0'])
})
test('Supabase session and access rules against local PostgreSQL',async t=>{
 const db=new PGlite()
 t.after(()=>db.close())
 await db.exec(`create role anon; create role authenticated; create role service_role; create schema auth;
 create table auth.users(id uuid primary key); create table auth.sessions(id uuid,user_id uuid,not_after timestamptz);
 insert into auth.users values ('${run}'); insert into auth.sessions values ('${run}','${run}',null);`)
 await db.exec(fs.readFileSync('schema.sql','utf8'))
 const call=async(op,value=null,sid=run)=>(await db.query('select public.gpat_gate($1,$2,$3,$4,$5::jsonb) as result',[run,sid,op,run,JSON.stringify(value)])).rows[0].result
 assert.equal(await call('access',null,'00000000-0000-0000-0000-000000000000'),null)
 assert.equal((await call('access')).paid,false)
 await db.exec('set role authenticated')
 await assert.rejects(call('access'),/permission denied/)
 await assert.rejects(db.exec("insert into public.gpat_access(user_id,paid_until) values ('"+run+"','infinity')"),/permission denied/)
 await db.exec("reset role; insert into public.gpat_access(user_id,paid_until) values ('"+run+"','infinity')")
 assert.equal((await call('access')).paid,true)
 await db.exec("update public.gpat_access set paid_until=now()-interval '1 second'")
 assert.equal((await call('access')).paid,false)
 await call('start',ids)
 assert.equal((await call('check',{id:ids[0]})).error,409)
 assert.equal((await call('submit',{ids,answers:{0:1}})).paid,false)
 assert.equal((await call('submit',{ids,answers:{0:2}})).error,409)
 assert.equal((await call('check',{id:ids[0]})).paid,false)
 await db.exec('update public.gpat_activity set requests=40')
 assert.equal((await call('check',{id:ids[0]})).error,429)
})
test('Google PKCE login, random token and cross-origin rejection',async t=>{
 Object.assign(process.env,{SUPABASE_URL:'https://demo.supabase.co',SUPABASE_PUBLISHABLE_KEY:'sb_publishable_demo',SUPABASE_SECRET_KEY:'sb_secret_demo',SITE_URL:'https://studio.test'})
 async function request(action,cookie='',method='GET'){
  const headers={}
  const res={setHeader(k,v){headers[k]=v},writeHead(status,h){this.statusCode=status;Object.assign(headers,h)},end(s){this.body=s}}
  await hub({method,url:'/api/hub?action='+action,headers:{host:'studio.test',cookie}},res)
  return {status:res.statusCode,headers,body:res.body}
 }
 const user={id:run,email:'user@example.test',email_confirmed_at:'today',app_metadata:{provider:'google'},identities:[{provider:'google',identity_data:{email_verified:true,email:'user@example.test'}}]}
 assert.ok(googleUser(user))
 assert.ok(!googleUser({...user,email:'different@example.test'}))
 assert.equal((await request('bundle')).status,401)
 assert.equal((await request('submit','','POST')).status,403)
 const login=await request('login')
 assert.equal(login.status,303)
 const url=new URL(login.headers.Location)
 assert.equal(url.searchParams.get('provider'),'google')
 const pkce=login.headers['Set-Cookie'][0].split(';')[0]
 const original=global.fetch
 t.after(()=>{global.fetch=original})
 let verified=false
 global.fetch=async(url,init)=>{
  if(String(url).includes('/token?grant_type=pkce')){
   const {code_verifier}=JSON.parse(init.body)
   verified=require('node:crypto').createHash('sha256').update(code_verifier).digest('base64url')===new URL(login.headers.Location).searchParams.get('code_challenge')
   return Response.json({user,access_token:'mock',refresh_token:'mock',expires_in:3600,token_type:'bearer'})
  }
  return Response.json({message:'invalid token'},{status:401})
 }
 assert.equal((await request('bundle','__Host-gpat-access=random')).status,401)
 const callback=await request('callback&code=fixture',pkce)
 assert.equal(verified,true)
 assert.equal(callback.headers.Location,'/')
 assert.ok(callback.headers['Set-Cookie'].some(s=>s.includes('gpat-access=mock; Secure; HttpOnly')))
})
