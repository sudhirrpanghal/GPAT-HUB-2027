const http=require('node:http'),fs=require('node:fs'),{randomUUID}=require('node:crypto')
const {grade,validate}=require('./api/hub').testing
for(const [port,tier] of [[4173,'free'],[4174,'paid']]){
 const paid=tier==='paid', bank=require('./private-build/'+tier+'.json')
 let active
 http.createServer(async(req,res)=>{
 const host='127.0.0.1:'+port
 const fail=n=>{res.writeHead(n);res.end()}
 if(req.headers.host!==host||req.headers['sec-fetch-site']==='cross-site'&&req.headers['sec-fetch-mode']!=='navigate')return fail(403)
 res.setHeader('Cache-Control','no-store')
 res.setHeader('Cross-Origin-Resource-Policy','same-origin')
 const u=new URL(req.url,'http://'+host),op=u.pathname==='/api/hub'&&u.searchParams.get('action')
 function json(x){res.setHeader('Content-Type','application/json');res.end(JSON.stringify(x))}
 try{
 if(op==='session')return /preview=out/.test(req.headers.cookie||'')?fail(401):json({id:'preview',email:tier+'@demo.invalid',paid})
 if(op==='login'||op==='logout'){
 res.setHeader('Set-Cookie','preview='+(op==='login'?'in':'out')+'; Path=/; SameSite=Strict')
 if(op==='login'){res.writeHead(302,{Location:'/'});return res.end()}
 return json({ok:true})
 }
 if(['start','submit','check'].includes(op)){
 if(req.headers.origin!=='http://'+host)return fail(403)
 let s='';for await(const chunk of req){s+=chunk;if(s.length>24000)return fail(413)}
 const body=JSON.parse(s),payload=validate(bank,op,body,paid)
 if(op==='start'){active={run:randomUUID(),ids:payload};return json({run:active.run})}
 if(op==='check'&&active&&!active.done&&active.ids.includes(body.id))return fail(409)
 if(op==='submit'){
 if(!active||body.run!==active.run||JSON.stringify(active.ids)!==JSON.stringify(body.ids))return fail(409)
 active.done=true
 }
 return json(grade(bank,op,payload))
 }
 let file='public'+(u.pathname==='/'?'/index.html':u.pathname)
 if(op==='bundle')file='private-build/'+tier+'.js.gz'
 if(op==='asset'){
 let name=u.searchParams.get('name')
 if(!/^(assets\/[\w-]+\.(svg|png)|herbarium-[a-f]\.png|hap-(female|male|regions|tones)\.js)$/.test(name)||!paid&&!require('./private-build/free-assets.json').includes(name))return fail(403)
 file='private-build/'+name+(name.endsWith('.js')?'.gz':'')
 }
 if(file.includes('..')||!fs.statSync(file,{throwIfNoEntry:false})?.isFile())return fail(404)
 if(file.endsWith('.gz'))res.setHeader('Content-Encoding','gzip')
 res.setHeader('Content-Type',({gz:'text/javascript',js:'text/javascript',html:'text/html; charset=utf-8',css:'text/css',woff:'font/woff',png:'image/png',svg:'image/svg+xml'})[file.split('.').pop()]||'text/plain')
 fs.createReadStream(file).pipe(res)
 }catch{fail(400)}
 }).listen(port,'127.0.0.1',()=>console.log(tier,port))
}
