// Stored progress belongs to one account and access tier on this device.
const prefix='studio-v2:'+account.id+':'+(PAID?'paid':'free')+':'
const store=window.localStorage
const userStorage={
 getItem:k=>store.getItem(prefix+k),
 setItem:(k,v)=>store.setItem(prefix+k,v),
 removeItem:k=>store.removeItem(prefix+k)
}
function showLocked(){
 PracticeLab.cleanup();Explore.cleanup()
 document.body.classList.remove('exam-running')
 app.innerHTML='<main class="container"><section class="hero"><div class="eyebrow">GPAT Study Studio</div><h1>Paid access required</h1><p>This section is part of full access. Online payments are not open yet. Contact the administrator to upgrade.</p><div class="hero-actions"><button data-go="examstart/'+FREE.paper+'">Free full mock</button><button class="secondary" data-go="challenge">Daily challenge</button><button class="secondary" data-go="home">Study library</button></div></section></main>'
 bindWorkspace('home')
 StudioMotion.paint(app)
}
function lockedView(view,id){
 if(PAID)return false
 if(['lab','mock','verify'].includes(view))return true
 if(view==='explore')return id!=='receptors'
 if(view==='classes')return !!id&&!FREE.classes.includes(id-1)
 if(view==='compounds'||view==='drug')return !!id&&!COMPOUNDS.some(m=>m.cid===+id)
 if(view.startsWith('exam')&&id)return id!==FREE.paper
 return ['chapter','question'].includes(view)&&!FREE.chapters.includes(id)
}
// Label for buttons that lead to the paywall. Empty when the route is open.
const paidTag=to=>lockedView(...to.split('/'))?' <span class="st-tag gold">Paid</span>':''
function apiError(err){
 if(err.status===401){location.reload();return}
 notify(({409:'Finish the active test first, or restart a replaced test.',429:'Too many attempts. Retry in one minute.',403:'Access changed. Reload the page.'})[err.status]||'Could not save this attempt. Please retry.')
}
function applyFeedback(q,details){
 Object.assign(q,details,{checked:true})
 // Only remember feedback for questions already answered by this user.
 if(!/^(lab|class):/.test(q.qid))try{userStorage.setItem('review:'+q.qid,JSON.stringify(details))}catch{}
}
// Drug profiles and the daily challenge can use questions from papers that are otherwise locked.
const paperQuestion=(k,i)=>EXAMS[k].questions[i]||FREE_QUESTIONS.find(r=>r.k===k&&r.i===i)?.q
const pendingChecks=new Set()
async function checkChoice(q,choice){
 if(pendingChecks.has(q.qid))return false
 pendingChecks.add(q.qid)
 try{
  const result=await hub('check',{id:q.qid,choice})
  applyFeedback(q,result)
  return true
 }catch(err){apiError(err);return false}
 finally{pendingChecks.delete(q.qid)}
}
function paperData(key){
 return {paper:key,ids:EXAMS[key].questions.map(q=>q.qid)}
}
async function beginPaper(key){
 try{return (await hub('start',paperData(key))).run}
 catch(err){apiError(err)}
}
let submitting=false
async function submitPaper(attempt,x){
 if(submitting)return false
 submitting=true
 try{
  const answers={...attempt.answers}
  const result=await hub('submit',{...paperData(attempt.key),run:attempt.run,answers})
  if(exam!==attempt)return false
  attempt.answers=answers
  attempt.result={right:result.right,wrong:result.wrong,score:result.score}
  for(const [i,key] of Object.entries(result.feedback))applyFeedback(x.questions[i],key)
  return true
 }catch(err){apiError(err);return false}
 finally{submitting=false}
}
function startStudio(){
 for(const q of [...STUDY.flatMap(c=>c.quiz||[]),...Object.values(EXAMS).flatMap(x=>x.questions),...FREE_QUESTIONS.map(r=>r.q)]){
  try{
   const previous=JSON.parse(userStorage.getItem('review:'+q.qid))
   if(previous)Object.assign(q,previous,{checked:true})
  }catch{}
 }
 Learn.init()
 render()
}
