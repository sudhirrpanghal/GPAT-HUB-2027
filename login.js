'use strict'
const hub = async (action,body) => {
  const response=await fetch('/api/hub?action='+action,body?{
    method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(body)
  }:{cache:'no-store'})
  if(!response.ok)throw Object.assign(new Error('Request failed'),{status:response.status})
  return response.json()
}
let account
function loginScreen(message,signin){
  document.querySelector('header').hidden=true
  document.getElementById('app').innerHTML='<main class="container"><section class="hero"><div class="eyebrow">GPAT Study Studio</div><h1>Study library</h1><p></p><div class="hero-actions"><button></button></div></section></main>'
  document.querySelector('main p').textContent=message
  const button=document.querySelector('main button')
  button.textContent=signin?'Continue with Google':'Retry'
  button.onclick=()=>location.assign(signin?'/api/hub?action=login':'/')
}
function script(src){
  return new Promise((resolve,reject)=>{
    const el=document.createElement('script')
    el.src=src;el.onload=resolve;el.onerror=reject
    document.body.append(el)
  })
}
async function boot(){
  document.querySelector('header').hidden=true
  try{
    account=await hub('session')
    const profile=document.createElement('button')
    profile.className='top-btn'
    profile.textContent=account.paid?'Paid':'Free'
    profile.title=account.email+' · Sign out'
    profile.onclick=async()=>{
      if(!confirm(account.email+' — Sign out?'))return
      try{await hub('logout',{});location.replace('/')}catch{alert('Sign out failed. Please retry.')}
    }
    document.getElementById('themeBtn').after(profile)
    if(account.paid){await script('/three.min.js');await script('/hap-decoder.js')}
    await script('/api/hub?action=bundle')
    document.querySelector('header').hidden=false
  }catch(error){
    const signin=error.status===401
    loginScreen(signin?(location.search.includes('failed')?'Sign-in failed. Please retry with a verified Google account.':'Sign in for a free full mock, daily questions, sample chapters and drug profiles.'):'Study library unavailable. Check your connection or contact the administrator.',signin)
  }
}
window.addEventListener('pageshow',ev=>{if(ev.persisted)location.reload()})
boot()
