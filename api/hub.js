const { createClient } = require('@supabase/supabase-js')
const fs = require('node:fs')
const path = require('node:path')
const {randomUUID} = require('node:crypto')
const dir = path.join(process.cwd(),'private-build')
const load = name => JSON.parse(fs.readFileSync(path.join(dir,name+'.json'),'utf8'))
const banks = {}
const fail = status => {throw Object.assign(new Error('Request denied'),{status})}
const options = {persistSession:false,autoRefreshToken:false,detectSessionInUrl:false}
function cookies(req,res){
  const values = Object.fromEntries((req.headers.cookie||'').split(/; */).map(s=>s.split('=')))
  const updates = new Map()
  const get = k=>values['__Host-gpat-'+k]
  function set(k,v,seconds=2592000){
    updates.set(k,'__Host-gpat-'+k+'='+(v||'')+'; Secure; HttpOnly; SameSite=Lax; Path=/; Max-Age='+(v?seconds:0))
    res.setHeader('Set-Cookie',[...updates.values()])
  }
  function save(session){
    set('access',session?.access_token)
    set('refresh',session?.refresh_token)
    set('pkce',null)
  }
  return {get,set,save}
}
function googleUser(user){
  return user?.email_confirmed_at && user.app_metadata?.provider==='google' &&
    user.identities?.some(i=>i.provider==='google'&&i.identity_data?.email_verified===true&&
      i.identity_data.email?.toLowerCase()===user.email?.toLowerCase())
}
function validate(bank,op,body,paid){
  const {id,choice,ids,answers,run}=body
  const valid=k=>typeof k==='string'&&Object.hasOwn(bank,k)
  if(op==='check'){
    if(!valid(id)||!bank[id].choices.includes(choice))fail(400)
    return {id}
  }
  if(!Array.isArray(ids)||!ids.length||ids.length>200||!ids.every(valid)||new Set(ids).size!==ids.length)fail(400)
  if(ids.some(k=>/^(chapter|lab|class):/.test(k)))fail(400)
  if(body.paper==='custom'){
    if(!paid||ids.length>125)fail(403)
  }else{
    const prefix=body.paper+':'
    if(ids.some((k,i)=>k!==prefix+i)||valid(prefix+ids.length))fail(400)
  }
  if(op==='start')return ids
  if(typeof run!=='string'||!/^[a-f0-9-]{36}$/.test(run)||!answers||Array.isArray(answers)||typeof answers!=='object')fail(400)
  for(const [i,pick] of Object.entries(answers)){
    if(!/^(0|[1-9]\d*)$/.test(i)||!ids[i]||!bank[ids[i]].choices.includes(pick))fail(400)
  }
  return {ids,answers}
}
function grade(bank,op,payload){
  if(op==='check')return bank[payload.id].feedback
  const feedback={}, {ids,answers}=payload
  let right=0,wrong=0
  for(const [i,pick] of Object.entries(answers)){
    const {choices,feedback:key}=bank[ids[i]]
    feedback[i]=key
    if(choices.includes(key.answer))pick===key.answer?right++:wrong++
  }
  return {feedback,right,wrong,score:4*right-wrong}
}
module.exports=async function hub(req,res){
  res.setHeader('Cache-Control','private, no-store')
  res.setHeader('Cross-Origin-Resource-Policy','same-origin')
  res.setHeader('Referrer-Policy','no-referrer')
  const send=(status,data)=>{res.statusCode=status;res.setHeader('Content-Type','application/json');res.end(JSON.stringify(data))}
  try{
    const {SUPABASE_URL:url,SUPABASE_PUBLISHABLE_KEY:key,SUPABASE_SECRET_KEY:secret,SITE_URL:site}=process.env
    if(!url||!key||!secret||!site)fail(503)
    const origin=new URL(site).origin
    if(req.headers.host!==new URL(site).host)fail(403)
    const query=new URL(req.url,origin).searchParams
    const op=query.get('action')
    const post=['check','start','submit','logout'].includes(op)
    if(req.method!==(post?'POST':'GET'))fail(405)
    if(post&&(req.headers.origin!==origin||req.headers['content-type']!=='application/json'))fail(403)
    const {set,get,save}=cookies(req,res)
    const storage={
      getItem:k=>k.endsWith('-code-verifier')?get('pkce')?Buffer.from(get('pkce'),'base64url').toString():null:null,
      setItem:(k,v)=>{if(k.endsWith('-code-verifier'))set('pkce',Buffer.from(v).toString('base64url'),600)},
      removeItem:k=>{if(k.endsWith('-code-verifier'))set('pkce',null)}
    }
    const client=createClient(url,key,{auth:{...options,persistSession:true,flowType:'pkce',storage}})
    const redirect=to=>{res.writeHead(303,{Location:to});res.end()}
    if(op==='login'){
      const {data,error}=await client.auth.signInWithOAuth({provider:'google',options:{
        redirectTo:origin+'/api/hub?action=callback',skipBrowserRedirect:true,queryParams:{prompt:'select_account'}
      }})
      if(error)fail(503)
      return redirect(data.url)
    }
    if(op==='callback'){
      if(!get('pkce')||!query.get('code'))return redirect('/?login=failed')
      const {data,error}=await client.auth.exchangeCodeForSession(query.get('code'))
      if(error||!googleUser(data.user))return redirect('/?login=failed')
      save(data.session)
      return redirect('/')
    }
    const admin=createClient(url,secret,{auth:options})
    let token=get('access')
    if(op==='logout'){
      save(null)
      if(get('refresh')&&(!token||!(await client.auth.getUser(token)).data.user)){
        const {data}=await client.auth.refreshSession({refresh_token:get('refresh')})
        token=data.session?.access_token
      }
      if(token)await admin.auth.admin.signOut(token,'local')
      return send(200,{ok:true})
    }
    let user=token&&(await client.auth.getUser(token)).data.user
    if(!user&&get('refresh')){
      const {data}=await client.auth.refreshSession({refresh_token:get('refresh')})
      if(data.session){
        save(data.session);token=data.session.access_token
        user=(await client.auth.getUser(token)).data.user
      }
    }
    if(!googleUser(user))fail(401)
    // Read the session identifier only after Supabase has verified the token.
    const sid=JSON.parse(Buffer.from(token.split('.')[1],'base64url')).session_id
    if(!sid)fail(401)
    async function gate(action,run_id=null,payload=null){
      const {data,error}=await admin.rpc('gpat_gate',{uid:user.id,sid,op:action,run_id,payload})
      if(error)fail(503)
      if(!data)fail(401)
      if(data.error)fail(data.error)
      return data.paid===true
    }
    const paid=await gate('access'),tier=paid?'paid':'free'
    if(op==='session')return send(200,{id:user.id,email:user.email,paid})
    if(op==='billing')return send(200,{provider:'razorpay',enabled:false})
    if(op==='bundle'||op==='asset'){
      let name=tier+'.js.gz',type='text/javascript; charset=utf-8'
      if(op==='asset'){
        name=query.get('name')||''
        if(!paid&&!load('free-assets').includes(name))fail(403)
        if(/^hap-(male|female|regions|tones)\.js$/.test(name))name+='.gz'
        else if(/^(assets\/[\w-]+\.(svg|png)|herbarium-[a-f]\.png)$/.test(name))type=name.endsWith('.svg')?'image/svg+xml':'image/png'
        else fail(404)
      }
      const file=path.join(dir,name)
      if(!fs.existsSync(file))fail(404)
      res.setHeader('Content-Type',type)
      if(name.endsWith('.gz'))res.setHeader('Content-Encoding','gzip')
      return require('node:stream/promises').pipeline(fs.createReadStream(file),res)
    }
    if(!post)fail(404)
    const body=req.body
    if(!body||JSON.stringify(body).length>24000)fail(400)
    const bank=banks[tier]??=load(tier)
    const payload=validate(bank,op,body,paid)
    const run=op==='start'?randomUUID():op==='submit'?body.run:null
    if(await gate(op,run,payload)!==paid)fail(403)
    return send(200,op==='start'?{run}:grade(bank,op,payload))
  }catch(error){
    if(!res.headersSent)send([400,401,403,404,405,409,429,503].includes(error.status)?error.status:503,{error:'Request unavailable'})
  }
}
module.exports.testing={validate,grade,googleUser}
