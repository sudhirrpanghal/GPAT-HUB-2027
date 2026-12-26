const {chromium}=require('playwright-core'),fs=require('fs'),z=require('zlib')
const {grade,validate}=require('./api/hub').testing
;(async()=>{
 const browser=await chromium.launch({channel:'chrome',headless:true})
 try{
 for(const paid of [false,true]){
 const tier=paid?'paid':'free',bank=require('./private-build/'+tier+'.json')
 const page=await browser.newPage()
 page.setDefaultTimeout(8000)
 page.on('pageerror',e=>{console.log(tier,e.stack.slice(0,300));process.exitCode=1})
 page.on('dialog',d=>d.accept())
 await page.route('**/*',async route=>{
  const r=route.request(),url=new URL(r.url()),op=url.searchParams.get('action')
  if(url.host!=='studio.test')return route.abort()
  if(op==='session')return route.fulfill({json:{paid,id:'tester',email:'test@test.invalid'}})
  if(op==='bundle')return route.fulfill({contentType:'text/javascript',body:z.gunzipSync(fs.readFileSync('private-build/'+tier+'.js.gz'))})
  if(['start','submit','check'].includes(op)){
   const body=r.postDataJSON(),payload=validate(bank,op,body,paid)
   return route.fulfill({json:op==='start'?{run:'a'.repeat(36)}:grade(bank,op,payload)})
  }
  const file=op==='asset'?'private-build/'+url.searchParams.get('name'):'public'+(url.pathname==='/'?'/index.html':url.pathname)
  if(!file.includes('..')&&fs.existsSync(file))return route.fulfill({path:file})
  return route.abort()
 })
 await page.goto('https://studio.test/')
 await page.waitForSelector('.subject-card')
 await page.evaluate(()=>document.querySelectorAll('dialog').forEach(x=>x.close()))
 console.log(tier,await page.locator('#app').innerText().then(t=>t.slice(0,70)))
 for(const hash of ['unit/u1','chapter/c7','exams','examstart/pyq2014','search/drug','classes','classes/1','compounds','analyse','calculators','challenge','explore/receptors','lab','mock','chapter/c12','home']){
  await page.evaluate(h=>location.hash=h,hash);await page.waitForTimeout(230)
  console.log(hash,(await page.locator('#app').innerText()).slice(0,32))
  if(hash==='explore/receptors'){
   await page.click('#xQuiz');await page.locator('[data-ans]').first().click();await page.waitForSelector('#xNext')
   await page.evaluate(()=>document.querySelectorAll('dialog').forEach(x=>x.close()))
  }
  if(hash==='lab'&&paid){await page.locator('[data-try]').first().click();await page.waitForSelector('[data-outcome]')}
  if(hash==='challenge'){await page.locator('[data-pick]').first().click();await page.waitForSelector('#dailyNext')}
  if(hash==='chapter/c7'||hash==='chapter/c12'){await page.locator('[data-qnum]').first().click();await page.waitForSelector('.quiz-feedback')}
  if(hash==='examstart/pyq2014'){
   await page.locator('#agree').check();await page.click('#startTimed')
   await page.locator('[data-exchoice]').first().click();await page.click('#submitExam')
   await page.waitForSelector('#examReview')
   if(!paid){
    await page.evaluate(()=>location.hash='examstart/pyq2014')
    await page.locator('#agree').check();await page.click('#startTimed')
    await page.waitForSelector('[data-exchoice]')
    await page.evaluate(()=>{exam.deadline=Date.now()-1;render()})
    await page.waitForSelector('#examReview')
   }
  }
 }
 await page.close()
 }
 }finally{await browser.close()}
})().catch(e=>{console.error(e.message.slice(0,350));process.exitCode=1})

