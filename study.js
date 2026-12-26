/* Study Studio · GPAT paper index, practice and personal dashboard. No network calls. */
function createStudyTools(){
 'use strict';
 const {subs,topics,papers,fix,nta}=GPAT_MAP;
 const dateIndex=()=>Math.floor((Date.now()+19800000)/86400000);
 const pretty=(d,extra={})=>new Date(d*86400000).toLocaleDateString('en-GB',{day:'numeric',month:'short',timeZone:'UTC',...extra});
 const ID=(k,i)=>k+':'+i;
 const label=r=>r.x.title+' · Q'+r.q.n;
 const tidy=s=>String(s??'').replace(/⟪\w+⟫/g,' [figure] ').replace(/::/g,':').replace(/\s+/g,' ').trim();
 const norm=s=>tidy(s).normalize('NFKD').toLowerCase().replace(/[αβγδμ]/gu,m=>({α:'alpha',β:'beta',γ:'gamma',δ:'delta',μ:'mu'})[m]).replace(/[^\p{L}\p{N}]+/gu,' ').trim();
 const tokens=s=>norm(s).split(' ').filter(Boolean);
 const match=(t,a)=>a.every(w=>t.includes(w));
 const wrap=(a,t)=>a.map(t).join('');
 const statuses=['NTA ID match','Reviewed correction','Linked key','Supplied key','Archive key','Unscored'];
 const records=[],pool=[],byId=new Map(),lookup=new WeakMap();
 const paperYear=x=>+x.title.match(/20\d\d/)[0];
 function enter(k,i,q,t){
   const x=EXAMS[k],year=paperYear(x);
   const id=ID(k,i),[s,topic]=topics[t],sub=subs[s][0];
   const oid=q.ntaMatch;
   const status=!gradeable(q)?5:q.corrected?1:oid?0:x.links?.[q.refNo]?.[1]?2:q.pyq?3:4;
   const r={id,k,i,q,x,year,t,s,sub,topic,oid,status};
   r.stem=tidy(q.text);
   r.search=norm([label(r),q.refLabel,q.n,topic,sub,q.text,...q.options,...(q.table||[]).flat(),q.explanation].join(' '));
   r.signature=JSON.stringify([tidy(q.text).toLowerCase(),q.table||'',q.visual??'',q.options.map(a=>tidy(a).toLowerCase()).sort()]);
   byId.set(id,r);lookup.set(q,r);return r
 }
 for(const [k,codes] of Object.entries(papers))EXAMS[k].questions.forEach((q,i)=>{
  const r=enter(k,i,q,codes[i]);records.push(r);if(r.status!==5)pool.push(r)
 });
 const extras=FREE_QUESTIONS.map(({k,i,q,t,daily})=>({r:enter(k,i,q,t),daily}));
 const dailyPool=PAID?pool.filter(r=>r.q.hasNote&&!r.q.corrected):extras.filter(x=>x.daily).map(x=>x.r);
 // The free analyser counts subjects across every paper without receiving the locked questions.
 const analysed=PAID?records:Object.entries(PAPER_SUBJECTS).flatMap(([k,codes])=>codes.map(c=>({k,s:c>>1,year:paperYear(EXAMS[k]),q:{scored:!!(c&1)}})));
 const analysedPapers=[...new Set(analysed.map(r=>r.k))];
 const key='gpat-personal-v21';
 let mem={days:{},runs:[],flags:{}};
 try{mem={...mem,...JSON.parse(localStorage.getItem(key)||'{}')}}catch{}
 function persist(){
  try{localStorage.setItem(key,JSON.stringify(mem))}
  catch{notify('Storage unavailable. This session will stay in memory.')}
 }
 const day=()=>expandDay(dateIndex());
 function expandDay(d,create=false){
  let a=mem.days[d];
  if(!a&&!create)return;
  if(a?.ids?.length===10)return a;
  const order=shuffle(subs.map((_,i)=>i),d*193+67);
  const source=shuffle(dailyPool,d*57+98117);
  const ids=a?.ids?.slice(0,5)||[];
  const used=new Set(ids.map(id=>byId.get(id)?.signature));
  const picks=order.concat(shuffle(order,d*457+57).slice(0,2));
  for(const s of picks.slice(ids.length)){
   const r=source.find(r=>r.s===s&&!used.has(r.signature))||source.find(r=>!used.has(r.signature));
   used.add(r.signature);ids.push(r.id);
  }
  const existing=a?.answers||[];
  a=mem.days[d]={ids,answers:existing,at:a?.at||Date.now(),i:a?.done?5:a?.i||0,legacyCredit:!!a?.done,done:false};
  for(const k in mem.days)if(+k<d-730)delete mem.days[k];
  persist();return a
 }
 const valid=id=>byId.has(id)&&gradeable(byId.get(id).q);
 const count=(arr,fn)=>arr.reduce((n,x)=>n+(fn(x)?1:0),0);
 function install(ids,mins){
  if(!Array.isArray(ids)||!ids.length||ids.length>125||!ids.every(valid))return false;
  Object.defineProperty(EXAMS,'custom',{configurable:true,enumerable:false,value:{title:'Custom GPAT mock',minutes:mins,source:'GPAT practice · '+ids.length+' questions',questions:ids.map(id=>byId.get(id).q)}});
  return true
 }
 function restore(a){if(a?.key==='custom'&&!install(a.set,a.duration))return null;return a}
 function describe(ids,answers){
  const summary=subs.map(()=>({n:0,right:0,wrong:0}));let right=0,wrong=0,total=0;
  ids.forEach((id,i)=>{
   if(!valid(id))return;
   const r=byId.get(id),b=summary[r.s];total++;b.n++;
   if(!Number.isInteger(answers[i]))return;
   if(answers[i]===r.q.answer){b.right++;right++}else{b.wrong++;wrong++}
  });
  return {summary,right,wrong,total};
 }
 function record(a){
  if(!a?.finished||!EXAMS[a.key])return;
  const x=EXAMS[a.key],when=a.submitted||a.deadline;
  if(mem.runs.some(b=>b.when===when&&b.k===a.key))return;
  let right=0,wrong=0;const total=gradeCount(x);
  x.questions.forEach((q,i)=>{if(gradeable(q)&&Number.isInteger(a.answers[i]))a.answers[i]===q.answer?right++:wrong++});
  mem.runs.unshift({when,k:a.key,ids:a.set||null,chosen:a.answers,total,right,wrong});
  mem.runs.length=Math.min(40,mem.runs.length);persist()
 }
 function runIds(run){return run.ids||(papers[run.k]?EXAMS[run.k].questions.map((_,i)=>ID(run.k,i)):[])}
 function stats(){
  const history=new Map();
  function add(ids,answers,at){ids.forEach((id,i)=>{if(valid(id)&&Number.isInteger(answers[i])&&(!history.has(id)||at>=history.get(id).at))history.set(id,{correct:answers[i]===byId.get(id).q.answer,at,pick:answers[i]})})}
  for(const r of mem.runs)add(runIds(r),r.chosen,r.when);
  for(const a of Object.values(mem.days))add(a.ids,a.answers,a.at);
  return history;
 }
 function streak(){
  let n=0,i=dateIndex();const earned=i=>mem.days[i]?.done||mem.days[i]?.legacyCredit;if(!earned(i))i--;
  while(earned(i--))n++;
  return n;
 }
 function shuffle(arr,seed){
  const a=arr.slice();let x=seed>>>0;
  for(let i=a.length-1;i>0;i--){x=(Math.imul(1664525,x)+1013904223)>>>0;const j=Math.floor(x/4294967296*(i+1));[a[i],a[j]]=[a[j],a[i]]}
  return a
 }
 const arrow=()=>ico('arrow',16);
 const btn=(route,label,cls='')=>`<button class="st-btn ${cls}" data-go="${e(route)}">${label}${paidTag(route)}</button>`;
 const tag=(text,tone='')=>`<span class="st-tag ${tone}">${e(text)}</span>`;
 const dot=s=>`<i class="st-dot" style="--dot:${subs[s][1]}"></i>`;
 const accent=(n,d)=>d?(100*n/d).toFixed(1).replace(/\.0$/,'')+'%':'—';
 const option=(v,t,sel=false)=>`<option value="${e(v)}"${sel?' selected':''}>${e(t)}</option>`;
 const urlQuery=s=>encodeURIComponent(s).replace(/'/g,'%27');
 const status=r=>tag(statuses[r.status],['teal','blue','','','','amber'][r.status]);
 function nav(current){
  const items=[['home','grid','Dashboard'],['challenge','bolt','Daily challenge'],['analyse','chart','PYQ analyser'],['mock','clock','Custom mock'],['verify','shield','Answer check'],[PAID?'explore/hap':'explore/receptors','flask','Interactive labs'],['calculators','calc','Calculators']];
  return `<nav class="st-nav" aria-label="Study tools">${wrap(items,([route,icon,t])=>`<button data-go="${route}" ${(route===current||(route==='explore/hap'&&current==='lab'))?'aria-current="page"':''}>${ico(icon,17)}<span>${t}${paidTag(route)}</span>${route==='challenge'&&day()?.done?ico('tick',14):''}</button>`)}</nav>`;
 }
 function frame(name,title,intro,body,action=''){
  app.innerHTML=`<main class="container tools">${nav(name)}<header class="st-head"><div><h1>${title}</h1><p>${intro}</p></div>${action}</header>${body}${foot()}</main>`
 }
 const bar=(n,d,color='var(--teal)')=>`<span class="st-line"><i style="width:${d?100*n/d:0}%;background:${color}"></i></span>`;
 function breakdown(detail){
  return `<div class="st-break">${wrap(detail.map((b,s)=>({...b,s})).filter(b=>b.n),b=>`<div>${dot(b.s)}<span>${e(subs[b.s][0])}</span><strong>${b.right}/${b.n}</strong><small>${b.wrong} wrong · ${b.n-b.right-b.wrong} blank</small></div>`)}</div>`
 }
 function scorePanel(ids,answers){
  if(!ids.length)return '';
  const z=describe(ids,answers);
  return `<section class="st-panel st-score"><div class="st-title"><h2>Subject report</h2>${tag(z.total+' scored items')}</div>${breakdown(z.summary)}<div class="st-actions">${btn('mock/missed','Practise missed questions '+arrow())}${btn('home','Dashboard')}</div></section>`
 }
 function homeCards(){
  const a=day(),n=a?.answers.length||0,history=stats(),good=count([...history.values()],x=>x.correct),wrong=history.size-good;
  const complete=a?.done,score=complete?describe(a.ids,a.answers).right:0;

  const recent=mem.runs.filter(r=>EXAMS[r.k]||r.k==='custom');
  const active=exam&&!exam.finished;
  const counts=subs.map((_,s)=>{const rows=[...history].filter(([id])=>byId.get(id).s===s);return {s,n:rows.length,w:count(rows,([,x])=>!x.correct)}});
  const focus=counts.filter(x=>x.w).sort((a,b)=>b.w-a.w)[0];
  return PracticeLab.home({n,complete,score,streak:streak(),active,wrong,focus:focus?subs[focus.s][0]:'',recent:recent[0],accuracy:accent(good,history.size)});
 }
 function runButton(r){
  const dt=pretty(Math.floor((r.when+19800000)/86400000)),title=r.k==='custom'?'Custom mock':EXAMS[r.k].title;
  return `<button class="st-row" data-go="history/${r.when}"><span><b>${e(title)}</b><small>${dt} · ${r.right+r.wrong} attempted</small></span><strong>${4*r.right-r.wrong}/${4*r.total}</strong>${arrow()}</button>`
 }
 function historyPage(id){
  let run=mem.runs.find(r=>String(r.when)===id);
  if(!run){
   const latest=stats(),attempts=mem.runs.filter(r=>r.k==='custom'||EXAMS[r.k]);
   const summary=subs.map(([name,col],s)=>{
    const tried=[...latest].filter(([id])=>byId.get(id).s===s),correct=count(tried,([,a])=>a.correct);
    return {s,name,col,n:tried.length,correct}
   }).filter(v=>v.n).sort((a,b)=>a.correct/a.n-b.correct/b.n);
   const right=count([...latest.values()],v=>v.correct);
   const panel=summary.length?`<div class="st-panel"><div class="st-title"><h2>Subject accuracy</h2>${tag(accent(right,latest.size)+' overall','teal')}</div><p>Your most recent response to each scored GPAT question in saved tests and challenges. Select a subject to practise it.</p>${wrap(summary,({s,name,col,n,correct})=>`<button class="st-count st-accuracy" data-go="mock/${s}">${dot(s)}<span>${e(name)}${bar(correct,n,col)}</span><b>${correct}/${n}</b><small>${accent(correct,n)}</small>${arrow()}</button>`)}${right<latest.size?btn('mock/missed','Retry mistakes '+arrow(),'soft'):''}</div>`:'';
   return frame('home','Performance history','Your last 40 submitted tests on this browser, newest first.',`<div class="${panel?'st-columns st-analytics':''}"><section class="st-panel"><h2>Submitted tests</h2>${wrap(attempts,runButton)||'<p>No submitted tests yet.</p>'}</section>${panel}</div>`,btn('mock','New mock '+arrow(),'solid'))
  }
  const ids=runIds(run),x=EXAMS[run.k];
  frame('home',e(run.k==='custom'?'Custom GPAT mock':x.title),`${4*run.right-run.wrong} / ${4*run.total} marks · ${run.right} correct · ${run.wrong} incorrect · ${run.total-run.right-run.wrong} blank · ${pretty(Math.floor((run.when+19800000)/86400000),{year:'numeric'})}`,scorePanel(ids,run.chosen)+`<div class="st-panel"><div class="st-title"><h2>Review answers</h2><label class="st-inline"><input type="checkbox" id="historyMiss"> Incorrect only</label></div><div id="historyRows"></div></div>`,btn('history','All attempts'));
  const rows=ids.length?ids.map(id=>byId.get(id)):x.questions.map((q,i)=>({k:run.k,x,q,i,id:ID(run.k,i)}));
  function paint(){
   $('historyRows').innerHTML=wrap(rows,(r,i)=>{let choice=run.chosen[i];const grade=!gradeable(r.q)?'Unscored':choice===undefined?'Blank':choice===r.q.answer?'Correct':'Incorrect';
    if($('historyMiss').checked&&grade!=='Incorrect')return '';
    return `<button class="st-row" data-inspect="${r.id}" data-picked="${choice??''}"><span><small>${e(label(r))}</small>${e(tidy(r.q.text).slice(0,108))}</span>${tag(grade,grade==='Correct'?'teal':grade==='Incorrect'?'amber':'')}${arrow()}</button>`
   })||'<p>No incorrect answers.</p>'
  }
  $('historyMiss').onchange=paint;paint()
 }


 const notice='Study keys can contain errors. Check the source and original option order before relying on an answer.';
 function evidence(r){
  const {q,x}=r,oid=q.oid;
  const [title,url]=x.links?.[q.refNo]||[x.source||'Study archive',''];
  const link=(s,u)=>/^https?:\/\//.test(u||'')?`<a href="${e(u)}" target="_blank" rel="noopener noreferrer">${e(s)} ↗</a>`:e(s);
  const where=[q.refLabel,q.sourcePage?'page '+q.sourcePage:''].filter(Boolean).join(' · ');
  return `<section class="st-evidence"><div class="st-title">${r.topic?status(r):tag(gradeable(q)?'Study key':'Unscored')}<span>${e(label(r))}</span></div>
   <p>${link(title,url)}${where?' · '+e(where):''}${q.learnLink?' · '+link('Reading',q.learnLink):''}</p>
   ${oid?`<p>Final NTA option ID · ${e(oid)}. ${link('Original question order',x.links[1][1])}. ${['pyq2021:28','pyq2021:115'].includes(r.id)?'The choices appear in a different order here.':'The ID is checked against the archived mapping.'}</p>`:''}
   ${q.printed?`<p>Original key · <b>${e(q.printed)}</b> &nbsp; Study key · <b>${gradeable(q)?'ABCDE'[q.answer]:'Excluded'}</b></p>`:''}
   ${q.ref?`<details><summary>${e(q.refTitle||'Study notes')}</summary><p>${e(q.ref)}</p></details>`:''}
   <small>${notice}</small></section>`
 }
 function qbody(q,picked,show,locked=false){
  const key=gradeable(q),selected=Number.isInteger(picked);
  return `<div class="st-question">
   <h3>${pyqCopy(q,q.text)}</h3>${qvisual(q)}
   <div class="st-choices">${wrap(q.options,(v,j)=>{
    const right=show&&key&&q.answer===j,chosen=selected&&picked===j;
    return `<button data-pick="${j}" ${show||locked?'disabled':''} class="${right?'st-right':chosen&&show&&key?'st-wrong':chosen?'st-chosen':''}"><b>${e(String(q.labels?.[j]||'ABCDE'[j]).toUpperCase())}</b><span>${pyqCopy(q,v,j)}</span>${right?ico('tick',17):chosen?ico('close',16):''}</button>`
   })}</div>
   ${show?`<div role="status" class="st-feed ${selected&&key&&picked!==q.answer?'is-wrong':''}"><strong>${!key?'Unscored · review only':(selected?(picked===q.answer?'Correct':'Incorrect · you chose '+'ABCDE'[picked])+' · ':'')+'Study answer '+'ABCDE'[q.answer]}</strong>${q.explanation||q.tip?`<p>${e(q.explanation||q.tip)}</p>`:''}</div>`:''}</div>`
 }
 function rec(id){
  if(byId.has(id))return byId.get(id);
  const [k,pos]=id.split(':'),x=EXAMS[k],i=+pos,q=x?.questions?.[i];
  return q?{id,k,x,i,q}:null
 }
 function inspect(id,picked,show=false){
  const r=rec(id);if(!r)return;
  const {q}=r;
  show=show&&q.checked;
  pop(label(r),'');
  const box=$('boxBody');
  function paint(){
   const flagged=Object.hasOwn(mem.flags,id);
   box.innerHTML=`<article class="st-check">${r.topic?`<p class="st-trail">${dot(r.s)}${e(r.sub)} / ${e(r.topic)}</p>`:''}
    ${qbody(q,picked,show)}
    ${!show?'':evidence(r)}
    <div class="st-actions">${show?'<button class="st-btn" id="tryKey">Try again</button>':''}${r.topic?`<button class="st-btn" id="flagKey">${ico('saved',15)} ${flagged?'Remove flag':'Flag for review'}</button>`:''}</div>
    ${flagged?`<label class="st-field">Private review note<textarea id="flagNote" maxlength="800" rows="3" placeholder="Record a doubt, correction or reference…">${e(mem.flags[id])}</textarea></label><small>Saved on this browser. Your note does not change the key.</small>`:''}
    </article>`;
   box.querySelectorAll('[data-pick]').forEach(b=>b.onclick=async()=>{if(!await checkChoice(q,+b.dataset.pick))return;picked=+b.dataset.pick;show=true;paint();box.querySelector('.st-feed').scrollIntoView({block:'nearest'})});
   if($('tryKey'))$('tryKey').onclick=()=>{show=false;picked=undefined;paint();$('reviewBox').scrollTop=0};
   if($('flagKey'))$('flagKey').onclick=()=>{
    if(flagged){if(mem.flags[id]&&!confirm('Remove the flag and your review note?'))return;delete mem.flags[id]}
    else mem.flags[id]='';
    persist();paint();$('flagNote')?.focus();if($('vState'))$('vState').dispatchEvent(new Event('change'))
   };
   if($('flagNote'))$('flagNote').oninput=ev=>{mem.flags[id]=ev.target.value;persist()};
  }
  paint()
 }
 function reviewBtn(q,pick){
  const r=lookup.get(q);
  return r?`<div class="st-actions st-keyline">${status(r)}<button class="st-btn" data-inspect="${r.id}" data-picked="${pick??''}">${ico('shield',16)} Check key & flag</button></div>`:'';
 }
 function card(r){
  return `<button class="st-row st-result" data-inspect="${r.id}"><span><small>${dot(r.s)}${e(label(r))} · ${e(r.topic)}${Object.hasOwn(mem.flags,r.id)?' · Flagged':''}</small>${e(r.stem.slice(0,158))}${r.stem.length>158?'…':''}</span>${status(r)}${arrow()}</button>`
 }
 function pager(element,items,template,size=12){
  let n=0;
  function display(){
   element.innerHTML=items.length?wrap(items.slice(n,n+size),template)+(items.length>size?`<div class="st-pager"><button class="st-btn" data-turn="-1" ${!n?'disabled':''}>Previous</button><span>${fmt(n+1)}–${fmt(Math.min(items.length,n+size))} of ${fmt(items.length)}</span><button class="st-btn" data-turn="1" ${n+size>=items.length?'disabled':''}>Next</button></div>`:''):'<div class="st-none">No matches. Try another term or clear a filter.</div>';
   element.querySelectorAll('[data-turn]').forEach(b=>b.onclick=()=>{n+=size*+b.dataset.turn;display();element.scrollIntoView({block:'start'})});
  }
  display();
 }
 function verify(){
  const choices=['All key sources','My flags',...statuses];const keys=Object.keys(papers);
  frame('verify','Answer check','Try a question, compare its key with the source and save any doubts for review.',
   `<div class="st-metrics">${wrap([['',fmt(records.length),'GPAT questions'],['0','247','NTA ID matches'],['1','11','Reviewed corrections'],['5','86','Unscored'],['flag',Object.keys(mem.flags).length,'My flags']],([v,n,s])=>`<button data-status="${v}"><b>${n}</b><small>${s}</small></button>`)}</div>
   <section class="st-panel"><div class="st-fields">
    <label class="st-field">Paper<select id="vPaper">${option('','All 18 papers')+wrap(keys,k=>option(k,EXAMS[k].title))}</select></label>
    <label class="st-field">Source or status<select id="vState">${wrap(choices,(s,i)=>option(i===0?'':i===1?'flag':i-2,s))}</select></label>
    <label class="st-field">Find a question<input type="search" placeholder="Topic, keyword, Q14 or ID" id="vQuery"></label>
   </div><div class="st-title"><h2 id="vCount" aria-live="polite"></h2><button id="vReset" class="st-btn plain">Reset filters</button></div>
   <details class="st-about"><summary>How to read the status labels</summary><p>The 2021 and 2022 final NTA keys were checked by question ID. Three dropped IDs are unscored. The archive supplies the question mapping and notes two re-ordered answers. Reviewed corrections preserve the previous key. A linked, supplied or archive key identifies the source and carries no independent correctness guarantee. Unscored questions are excluded from marks, challenges and custom mocks.</p></details>
   <div id="verifyList"></div></section>`);
  function update(){
   const f=$('vState').value,k=$('vPaper').value,str=$('vQuery').value.trim(),words=tokens(str),num=str.match(/^(?:q\s*|#)(\d+)$/i);
   const filtered=records.filter(r=>(!k||r.k===k)&&(!f||(f==='flag'?Object.hasOwn(mem.flags,r.id):+f===r.status))&&(num?+r.q.n===+num[1]:match(r.search,words)));
   $('vCount').textContent=fmt(filtered.length)+' question'+(filtered.length===1?'':'s');
   app.querySelectorAll('[data-status]').forEach(b=>{b.setAttribute('aria-pressed',String(f===b.dataset.status));if(b.dataset.status==='flag')b.querySelector('b').textContent=Object.keys(mem.flags).length});
   pager($('verifyList'),filtered,card)
  }
  $('vState').onchange=$('vPaper').onchange=$('vQuery').oninput=update;
  app.querySelectorAll('[data-status]').forEach(b=>b.onclick=()=>{$('vState').value=b.dataset.status;update()});
  $('vReset').onclick=()=>{$('vState').value=$('vPaper').value=$('vQuery').value='';update()};update()
 }
 function challenge(feedback=false){
  const d=dateIndex();
  const a=expandDay(d,true),rows=a.ids.map(id=>byId.get(id));
  const answered=a.answers.length,score=describe(a.ids,a.answers).right;
  const dates=Array.from({length:7},(_,i)=>d-6+i);
  const week=`<div class="st-week">${wrap(dates,d=>`<div title="${pretty(d)} · ${mem.days[d]?.done?'Complete':'Incomplete'}" class="${mem.days[d]?.done?'is-done':''} ${d===dateIndex()?'is-now':''}"><small>${pretty(d,{day:undefined,month:undefined,weekday:'short'})}</small><b>${mem.days[d]?.done?ico('tick',16):new Date(d*86400000).getUTCDate()}</b></div>`)}</div>`;
  const side=`<aside class="st-panel st-side ten-list"><div class="st-title"><h2>Today’s set</h2>${tag(streak()+' day streak','teal')}</div>${wrap(rows,(r,j)=>`<div class="st-step ${j===a.i?'active':''}"><b>${j+1}</b><span>${e(r.sub)}</span>${j<answered?ico(a.answers[j]===r.q.answer?'tick':'close',16):''}</div>`)}
    <p>Ten past questions across eight subjects. A new set opens at midnight IST. Complete all ten to extend your streak.</p>${week}</aside>`;
  function fresh(){if(d===dateIndex())return true;render();return false}
  if(a.done&&!feedback){
   frame('challenge','Challenge complete',`${pretty(d)} · ${score} of 10 correct · ${streak()} day streak`,`<section class="st-panel"><div class="st-title"><h2>Revisit today’s answers</h2>${tag(10*score+'% accuracy','teal')}</div>
    ${week}${wrap(rows,(r,i)=>`<button class="st-row" data-inspect="${r.id}" data-picked="${a.answers[i]}"><span><small>${e(label(r))} · ${e(r.topic)}</small>${e(r.stem.slice(0,120))}</span>${a.answers[i]===r.q.answer?tag('Correct','teal'):tag('Incorrect','amber')}${arrow()}</button>`)}</section>`,btn('mock','Build a mock '+arrow(),'solid'));return
  }
  const r=rows[a.i],done=a.i<answered;
  frame('challenge','Daily challenge',pretty(d,{year:'numeric'})+' · '+answered+' of 10 answered',`<div class="st-columns"><section class="st-panel st-play">
    ${bar(answered,10)}<div class="st-title"><span class="st-kicker">Question ${a.i+1} of 10</span><small>${e(label(r))}</small></div>
    ${qbody(r.q,a.answers[a.i],done)}
    ${done?`<div class="st-actions"><button class="st-btn solid" id="dailyNext">${a.i===9?'See results':'Next question'} ${arrow()}</button><button class="st-btn" data-inspect="${r.id}" data-picked="${a.answers[a.i]}">Check source</button></div>`:''}
   </section>${side}</div>`,tag(score+' correct','teal'));
  app.querySelectorAll('[data-pick]').forEach(b=>b.onclick=async()=>{
   if(!fresh()||a.answers.length!==a.i)return;
   if(!await checkChoice(r.q,+b.dataset.pick)||a.answers.length!==a.i)return;
   a.answers.push(+b.dataset.pick);a.at=Date.now();if(a.answers.length===10)a.done=true;
   persist();
   challenge(true);
   app.querySelector('.st-feed')?.scrollIntoView({block:'nearest'})
  });
  if($('dailyNext'))$('dailyNext').onclick=()=>{if(!fresh())return;if(a.i<9)a.i++;persist();render()}
 }


 const years=Array.from({length:17},(_,i)=>2026-i);
 function scopeFields(first=2010,last=2026){
  return `<label class="st-field">From<select id="stFrom">${wrap(years,y=>option(y,y,y===first))}</select></label><label class="st-field">Through<select id="stTo">${wrap(years,y=>option(y,y,y===last))}</select></label>
    <label class="st-field">Paper<select id="stPaper">${option('','All in range')+wrap(analysedPapers,k=>option(k,EXAMS[k].title))}</select></label>`
 }
 function scope(){
  const lo=+$('stFrom').value,hi=+$('stTo').value;
  for(const el of $('stPaper').options){
   const year=Number(el.text.match(/20\d\d/)?.[0]);
   el.disabled=!!year&&(year<lo||year>hi);
   if(el.disabled&&el.selected)$('stPaper').value='';
  }
  return {lo,hi,k:$('stPaper').value}
 }
 function bindScope(fn){
  $('stFrom').onchange=()=>{if(+$('stFrom').value>+$('stTo').value)$('stTo').value=$('stFrom').value;fn()};
  $('stTo').onchange=()=>{if(+$('stTo').value<+$('stFrom').value)$('stFrom').value=$('stTo').value;fn()};
  $('stPaper').onchange=()=>fn()
 }
 const allowed=(r,f)=>r.year>=f.lo&&r.year<=f.hi&&(!f.k||f.k===r.k);
 const sortedTopics=Object.keys(topics).sort((a,b)=>topics[a][1].localeCompare(topics[b][1]));
 function analyse(){
  let sub=-1,topic='',expanded=false;
  frame('analyse','PYQ topic analyser','Explore subject weightage and compare topic frequency across past papers.',`
   <section class="st-panel st-fields st-filters">${scopeFields()}<label class="st-field">Count<select id="stGrade">${option('all','All questions')+option('graded','Scored only')}</select></label><button id="stReset" class="st-btn">Reset</button></section>
   <div class="st-columns st-analytics">
    <section class="st-panel"><div class="st-title"><h2>Subject weightage</h2><small id="stTotal"></small></div><div id="stStack"></div><div id="stShare"></div></section>
    ${PAID?'':'<section class="st-panel"><div class="st-title"><h2>Topics</h2><span class="st-tag gold">Paid</span></div><p>Full access shows how often each topic appears in every paper and builds custom mocks by topic.</p></section>'}
    <section class="st-panel" ${PAID?'':'hidden'}><div class="st-title"><h2>Topics</h2><button id="stClear" class="st-btn plain">All subjects</button></div><label class="st-field"><span class="only-sr">Find a topic</span><input type="search" placeholder="Filter topics" id="stTopicFilter"></label><div id="stTopics"></div><button id="stMore" class="st-btn plain"></button></section>
   </div>
   <section class="st-panel st-trends"><div class="st-title"><h2 id="stTrendTitle"></h2><small>Share of each paper</small></div><div id="stTrend"></div><p id="stReadout" aria-live="polite"></p></section>
`,btn('mock','Build a mock '+arrow(),'solid'));
  function draw(){
   const f=scope(),base=analysed.filter(r=>($('stGrade').value!=='graded'||gradeable(r.q))&&allowed(r,f));
   const subjects=subs.map(([name,color],s)=>({s,name,color,n:count(base,r=>r.s===s)})).sort((a,b)=>b.n-a.n);
   const rows=base.filter(r=>sub===-1||r.s===sub);
   const results=rows.filter(r=>!topic||r.t===topic);
   const choices=sortedTopics.map(t=>({t,n:count(rows,r=>r.t===t)})).filter(o=>o.n&&match(norm(topics[o.t][1]),tokens($('stTopicFilter').value))).sort((a,b)=>b.n-a.n);
   const groups=[...new Set(base.map(r=>r.k))].reverse().map(k=>({k,x:EXAMS[k],n:count(results,r=>r.k===k),total:count(base,r=>r.k===k)}));
   $('stTotal').textContent=fmt(base.length)+' questions · '+groups.length+' paper'+(groups.length===1?'':'s');
   $('stStack').innerHTML=wrap(subjects,({s,n,name,color})=>n?`<button title="${e(name)} · ${accent(n,base.length)}" aria-label="${e(name)}" data-subject="${s}" style="background:${color};width:${100*n/base.length}%"></button>`:'');
   $('stShare').innerHTML=wrap(subjects,({s,n,name,color})=>`<button class="st-count" data-subject="${s}" aria-pressed="${s===sub}">${dot(s)}<span>${e(name)}</span><b>${fmt(n)}</b><small>${accent(n,base.length)}</small></button>`);
   $('stTopics').innerHTML=wrap(choices.slice(0,expanded?undefined:6),({t,n})=>`<button class="st-count" data-tt="${t}" aria-pressed="${t===topic}"><span>${e(topics[t][1])}${bar(n,choices[0].n,subs[topics[t][0]][1])}</span><b>${n}</b><small>${accent(n,rows.length)}</small></button>`)||'<p>No topics match your filters.</p>';
   $('stMore').hidden=choices.length<=6;$('stMore').textContent=expanded?'Show top six':'All '+choices.length+' topics ↓';
   const focus=topic?topics[topic][1]:sub!==-1?subs[sub][0]:'All subjects';
   $('stTrendTitle').textContent=focus+' by paper';
   const scale=Math.max(...groups.map(g=>g.n/g.total),.01);
   const overview=sub<0&&!topic;
   const stack=k=>{
    const qs=base.filter(r=>r.k===k);
    return wrap(subs,([name,color],s)=>{
     const n=count(qs,r=>r.s===s);
     return n?`<i style="height:${100*n/qs.length}%;background:${color}" title="${e(name)} · ${n} / ${qs.length} (${accent(n,qs.length)})"></i>`:''
    })
   };
   $('stTrend').classList.toggle('stacked',overview);
   $('stTrend').innerHTML=wrap(groups,({k,x,n,total})=>`<button data-paper="${k}" aria-label="${e(x.title)} · ${n} of ${total}" title="${e(x.title)} · ${n} / ${total} (${accent(n,total)})"><strong>${overview?n:accent(n,total)}</strong><span>${overview?stack(k):`<i style="height:${100*n/total/scale}%;background:${subs[sub]?.[1]||'var(--teal)'}"></i>`}</span><small>${x.title.slice(5).replace(' · Shift ',' S')}</small></button>`);
   const n=count(results,r=>gradeable(r.q));
   $('stReadout').textContent=fmt(results.length)+' of '+fmt(base.length)+' questions ('+accent(results.length,base.length)+') · '+fmt(n)+' scored. Select a bar to filter by paper.';
   app.querySelectorAll('[data-subject]').forEach(b=>b.onclick=()=>{sub=+b.dataset.subject===sub?-1:+b.dataset.subject;topic='';expanded=false;$('stTopicFilter').value='';draw()});
   app.querySelectorAll('[data-tt]').forEach(b=>b.onclick=()=>{topic=b.dataset.tt===topic?'':b.dataset.tt;draw();$('stTrendTitle').scrollIntoView({block:'nearest'})});
   app.querySelectorAll('[data-paper]').forEach(b=>b.onclick=()=>{$('stPaper').value=f.k===b.dataset.paper?'':b.dataset.paper;draw()})
  }
  bindScope(draw);$('stGrade').onchange=draw;
  $('stTopicFilter').oninput=()=>{expanded=false;draw()};
  $('stClear').onclick=()=>{sub=-1;topic='';expanded=false;$('stTopicFilter').value='';draw()};
  $('stMore').onclick=()=>{expanded=!expanded;draw()};$('stReset').onclick=analyse;draw()
 }
 function mock(initial,rest){
  const [t,lo,hi,k]=rest,history=stats(),selected=new Set(subs.map((_,i)=>i));
  if(initial!==undefined&&subs[+initial]){selected.clear();selected.add(+initial)}
  if(topics[t]){selected.clear();selected.add(topics[t][0])}
  const missed=initial==='missed';
  frame('mock','Custom mock test','Choose your subjects, paper range and time limit. The preview updates as you edit.',
    `<div class="st-columns st-create">
     <section class="st-panel"><div class="st-title"><h2>Choose subjects</h2><button id="stAll" class="st-btn plain">Select all</button></div>
     <div class="st-checks">${wrap(subs,([name],s)=>`<button data-ms="${s}">${dot(s)}<span>${e(name)}</span><b>${ico('tick',14)}</b></button>`)}</div>
     <div class="st-fields st-two"><label class="st-field">Topic<select id="mTopic"></select></label>
     <label class="st-field">Question pool<select id="mSource">${option('all','All scored PYQs')+option('notes','With explanations')+option('nta','NTA ID matches')+option('unseen','Unattempted')+option('missed','Previous mistakes',missed)+option('flags','My flagged questions')}</select></label></div>
     <div class="st-fields">${scopeFields(+lo||2010,+hi||2026)}</div>
     <div class="st-fields"><label class="st-field">Questions<input type="number" min="1" max="125" step="1" value="25" id="mCount"></label>
     <label class="st-field">Minutes<input type="number" min="1" max="300" step="1" value="35" id="mTime"></label>
     <label class="st-field">Distribution<select id="mMix">${option('random','Random mix')+option('even','Balance subjects')}</select></label></div>
     <div class="st-actions">${wrap([10,25,50,100,125],n=>`<button class="st-btn" data-count="${n}">${n} Q</button>`)}</div>
     </section>
     <aside class="st-panel st-side"><div class="st-title"><span class="st-kicker">${ico('stack',16)} Test preview</span><button id="mShuffle" class="st-btn plain">Reshuffle</button></div>
     <h2 id="mReady" aria-live="polite"></h2><div id="mPlan"></div>
     <p id="mInfo"></p><button class="st-btn solid" id="mStart">Start timed mock ${arrow()}</button>
     <p>+4 correct · −1 incorrect · 0 blank. Unscored questions and exact repeats are removed. Attempts and flags stay on this browser.</p></aside>
    </div>`,btn('analyse','Analyse PYQs '+arrow()));
  if(papers[k])$('stPaper').value=k;
  let draw=[],seed=Date.now(),available=0;
  function options(t){
   $('mTopic').innerHTML=option('','All selected topics')+wrap(sortedTopics.filter(j=>selected.has(topics[j][0])),j=>option(j,topics[j][1],j===t));
  }
  function preview(auto=false){
   const f=scope(),t=$('mTopic').value,source=$('mSource').value,used=new Set();
   const rows=pool.filter(r=>allowed(r,f)&&selected.has(r.s)&&(!t||t===r.t)&&(
    source==='all'||source==='notes'&&r.q.explanation||source==='nta'&&r.oid||source==='unseen'&&!history.has(r.id)||source==='flags'&&Object.hasOwn(mem.flags,r.id)||source==='missed'&&history.get(r.id)?.correct===false
   )&&!used.has(r.signature)&&used.add(r.signature));
   available=rows.length;
   if(auto&&available){$('mCount').value=Math.min(available,+$('mCount').value||25);if(!$('mTime').dataset.edited)$('mTime').value=Math.ceil(1.4*+$('mCount').value)}
   const n=+$('mCount').value,min=+$('mTime').value;
   app.querySelectorAll('[data-ms]').forEach(b=>b.setAttribute('aria-pressed',String(selected.has(+b.dataset.ms))));
   $('stAll').textContent=selected.size===subs.length?'Clear all':'Select all';
   app.querySelectorAll('[data-count]').forEach(b=>{b.disabled=+b.dataset.count>available;b.setAttribute('aria-pressed',String(+b.dataset.count===n))});
   const warning=!selected.size?'Select at least one subject.':!available?'No eligible questions. Try another pool or expand the year range.':!Number.isInteger(n)||n<1||n>Math.min(available,125)?'Enter 1 to '+Math.min(125,available)+' questions.':!Number.isInteger(min)||min<1||min>300?'Enter 1 to 300 minutes.':'';
   $('mStart').disabled=!!warning;
   let items=shuffle(rows,seed);
   if($('mMix').value==='even'){
    const lists=shuffle([...selected],seed+42).map(s=>items.filter(r=>r.s===s));items=[];
    while(items.length<rows.length&&items.length<125)for(const bucket of lists)if(bucket.length)items.push(bucket.pop())
   }
   draw=warning?[]:items.slice(0,n);
   $('mReady').textContent=fmt(available)+' available';
   $('mPlan').innerHTML=warning?`<p class="st-warn">${warning}</p>`:wrap(subs,([name,color],s)=>{
    const c=count(draw,r=>r.s===s);
    return c?`<div class="st-portions"><span>${e(name)}</span><b>${c}</b>${bar(c,draw.length,color)}</div>`:''
   });
   $('mInfo').textContent=warning?'':n+' questions · '+min+' min · '+(4*n)+' marks'
  }
  options(t);
  app.querySelectorAll('[data-ms]').forEach(b=>b.onclick=()=>{const s=+b.dataset.ms;selected.has(s)?selected.delete(s):selected.add(s);options('');preview(true)});
  $('stAll').onclick=()=>{const all=selected.size===subs.length;selected.clear();if(!all)subs.forEach((_,i)=>selected.add(i));options('');preview(true)};
  bindScope(()=>preview(true));
  $('mTopic').onchange=$('mSource').onchange=()=>preview(true);
  $('mTime').oninput=()=>{$('mTime').dataset.edited='1';preview()};
  $('mMix').onchange=$('mCount').oninput=()=>preview();
  app.querySelectorAll('[data-count]').forEach(b=>b.onclick=()=>{$('mCount').value=b.dataset.count;$('mTime').value=Math.ceil(+b.dataset.count*1.4);preview()});
  $('mShuffle').onclick=()=>{seed=Date.now();preview();notify('Questions reshuffled')};
  $('mStart').onclick=async()=>{
   preview();if(!draw.length)return;
   if(exam&&!exam.finished&&!confirm('Starting this mock replaces your unfinished test. Continue?'))return;
   const duration=+$('mTime').value,set=draw.map(r=>r.id);if(!install(set,duration))return;
   const run=await beginPaper('custom');if(!run)return;exam={run,key:'custom',set,paperVersion:12,name:exam?.name||'Pharmacy aspirant',answers:{},marked:{},visited:{0:true},index:0,deadline:Date.now()+duration*60000,duration,finished:false};
   esave();go('exam/custom')
  };preview(true)
 }


 let index=null;
 const groups=['All','Chapters','Drugs & compounds','Drug classes','GPAT PYQs','Chapter quizzes','Other tests','Papers','My notes','Study tools'];
 function buildIndex(){
  const rows=[];
  function add(type,name,summary,to,extra='',inspect=''){
   const title=norm(name);
   rows.push({type,name,summary,to,inspect,title,all:title+' '+norm(summary+' '+extra)})
  }
  for(const c of STUDY){
   const title=chapterLabel(c.title);
   add(1,title,chapterText(c),'chapter/'+c.id,U[c.unit].title);
   for(const [i,q] of (c.quiz||[]).entries())add(5,title+' · Q'+q.n,tidy(q.q),'question/'+c.id+'/'+i,Object.values(q.o||{}).join(' '));
  }
  for(const m of COMPOUNDS){
   const z=DRUG_NOTES[m.cid],o=PHARMA.compoundMoA[m.cid];
   add(2,z?.name||m.name,m.label+' · '+o.text,(z?'drug/':'compounds/')+m.cid,[m.name,m.cid,m.formula,m.alias,m.tags?.flat(),z?.use,z?.sar,z?.effects,PHARMA.items[o.classId]?.title].join(' '));
  }
  for(const c of PHARMA.items)if(!c.locked)add(3,c.title,c.topic+' · '+c.drugs.join(', '),'classes/'+(c.group+1)+'/moa-'+c.id,[c.text,c.common,c.alert].join(' '));
  for(const [k,x] of Object.entries(EXAMS)){
   add(7,x.title,x.group+' · '+(x.count||x.questions.length)+' questions','examstart/'+k);
   x.questions.forEach((q,i)=>{
    const r=lookup.get(q);
    add(r?4:6,label({x,q}),tidy(q.text),'',r?.search||q.options.join(' '),ID(k,i))
   });
  }
  PracticeLab.index(add);Explore.index(add);index=rows;
 }
 function results(query){
  if(!index)buildIndex();
  const t=norm(query),words=tokens(query);
  if(!t)return [];
  const notes=STUDY.flatMap(c=>{
   const s=[state.notes[c.id],...(state.clips[c.id]||[])].filter(Boolean).join(' · ');
   return s?[{name:chapterLabel(c.title),title:norm(c.title),summary:s,all:norm(s),type:8,to:'chapter/'+c.id}]:[];
  });
  const found=[];
  for(const r of index.concat(notes)){
   if(!match(r.all,words))continue;
   const rank=r.title===t?100:r.title.startsWith(t)?85:r.title.includes(t)?78:match(r.title,words)?70:r.all.includes(t)?45:20;
   found.push({r,score:rank+([0,6,9,8,5,4,2,7,1,8][r.type])})
  }
  return found.sort((a,b)=>b.score-a.score).map(x=>x.r)
 }
 function resultMarkup(r,query,mini=false){
  const text=r.summary,pos=text.toLowerCase().indexOf(query.toLowerCase()),start=Math.max(0,pos-48),limit=mini?84:210;
  const excerpt=(start?'…':'')+text.slice(start,start+limit)+(text.length>start+limit?'…':'');
  const safe=e(excerpt),re=e(query).replace(/[.*+?^{}$()|[\]\\]/g,'\\$&');
  const goTo=r.to+(r.type===1&&pos!==-1?'/'+urlQuery(query):'');
  return `<button class="st-row st-found" ${r.inspect?'data-inspect="'+e(r.inspect)+'"':'data-go="'+e(goTo)+'"'}><span><small>${e(groups[r.type])}</small><b>${e(r.name)}${r.inspect?'':paidTag(r.to)}</b><span>${re?safe.replace(new RegExp(re,'ig'),m=>'<mark>'+m+'</mark>'):safe}</span></span>${arrow()}</button>`
 }
 function searchPage(query){
  $('globalInput').value=query;
  const found=results(query),counts=groups.map((_,i)=>i?count(found,r=>r.type===i):found.length);
  frame('search','Search results',fmt(found.length)+' matches for “'+e(query)+'”',`<section class="st-panel">
    <div class="st-actions st-categories">${wrap(groups,(s,i)=>counts[i]||!i?`<button class="st-btn" data-category21="${i}">${e(s)} · ${fmt(counts[i])}</button>`:'')}</div>
    <div id="search21"></div></section>`);
  function update(k){
   app.querySelectorAll('[data-category21]').forEach(b=>b.setAttribute('aria-pressed',String(+b.dataset.category21===k)));
   pager($('search21'),k?found.filter(r=>r.type===k):found,r=>resultMarkup(r,query))
  }
  app.querySelectorAll('[data-category21]').forEach(b=>b.onclick=()=>update(+b.dataset.category21));update(0)
 }
 function init(){
  Object.assign(uiPaths,{flask:'M9 3h6M10 3v7l-6 9q-1 2 1 2h14q2 0 1-2l-6-9V3M8 14h8M12 17h.01',calc:'M6 2h12q2 0 2 2v16q0 2-2 2H6q-2 0-2-2V4q0-2 2-2M8 6h8v3H8zM8 13h.2m3.7 0h.2m3.7 0h.2M8 17h.2m3.7 0h.2m3.7 0h.2',edit22:'M12 20h9M3 21l5-1L21 7l-4-4L4 16zM14 6l4 4',chart:'M3 3v18h18M8 16v-4m5 4V5m5 11V9',shield:'M12 2l8 3v6c0 5-4 9-8 11-4-2-8-6-8-11V5l8-3ZM8 12l3 3 5-6',grid:'M3 3h7v7H3zM14 3h7v7h-7zM3 14h7v7H3zM14 14h7v7h-7z'});
  const form=$('globalForm'),input=$('globalInput'),list=document.createElement('div');
  list.id='stSuggest';list.hidden=true;list.setAttribute('aria-label','Search suggestions');
  form.after(list);input.setAttribute('aria-controls','stSuggest');input.autocomplete='off';
  let job=null;
  function hide(){clearTimeout(job);list.hidden=true;input.setAttribute('aria-expanded','false')}
  function draw(){
   const q=input.value.trim().slice(0,130);if(norm(q).length<2||route().startsWith('exam/')||input!==document.activeElement){hide();return}
   const found=results(q),r=[],types=new Set();
   for(const item of found)if(!types.has(item.type)&&r.length<5){types.add(item.type);r.push(item)}
   for(const item of found.slice(0,5))if(!r.includes(item)&&r.length<5)r.push(item);
   const b=form.getBoundingClientRect();
   list.style.top=b.bottom+7+'px';list.style.right=Math.max(10,innerWidth-b.right)+'px';
   list.innerHTML=wrap(r,item=>resultMarkup(item,q,true))+(r.length?btn('search/'+urlQuery(q),'All '+fmt(found.length)+' results '+arrow(),'soft'):'<p>No matches. Try a drug, subject or year.</p>');
   list.hidden=false;input.setAttribute('aria-expanded','true')
  }
  input.oninput=()=>{hide();job=setTimeout(draw,160)};
  input.onfocus=input.oninput;
  document.addEventListener('keydown',ev=>{
   if(list.hidden)return;
   if(ev.key==='Escape'){hide();input.focus();hide()}
   if(!['ArrowDown','ArrowUp'].includes(ev.key))return;
   const rows=[input,...list.querySelectorAll('button')],i=rows.indexOf(ev.target);if(i<0)return;
   ev.preventDefault();rows[(i+(ev.key==='ArrowDown'?1:-1)+rows.length)%rows.length].focus();clearTimeout(job)
  });
  window.addEventListener('resize',hide);window.addEventListener('hashchange',hide);
  document.addEventListener('focusin',ev=>{if(!list.contains(ev.target)&&!form.contains(ev.target))hide()});
  document.addEventListener('pointerdown',ev=>{if(!list.contains(ev.target)&&!form.contains(ev.target))hide()});
  form.addEventListener('submit',hide);
  document.addEventListener('click',ev=>{
   const b=ev.target.closest('button');if(!b)return;
   if(list.contains(b)){hide();if(b.dataset.go)go(b.dataset.go)}
   if(b.dataset.inspect)inspect(b.dataset.inspect,b.dataset.picked?Number(b.dataset.picked):undefined,b.dataset.picked!==undefined);
  });
  $('reviewBox').addEventListener('close',()=>{if(!$('reviewBox').open&&$('reviewBox').querySelector('.st-check'))$('reviewBox').replaceChildren()});
  if(exam?.finished)record(exam);
  let today=dateIndex();
  function change(){
   if(document.hidden||today===dateIndex()||document.querySelector('dialog[open]'))return;
   today=dateIndex();
   if(['challenge','home'].includes(route()))render();
  }
  setInterval(change,1000);document.addEventListener('visibilitychange',change);
 }
 function routeView(view,id,rest){PracticeLab.cleanup();Explore.cleanup();
  switch(view){
   case 'explore':Explore.open(id,rest[0]);break;
   case 'lab':PracticeLab.lab(id);break;
   case 'calculators':PracticeLab.calculators(id);break;
   case 'challenge':challenge();break;
   case 'history':historyPage(id);break;
   case 'analyse':analyse();break;
   case 'verify':verify();break;
   case 'mock':mock(id,rest);break;
   case 'search':{let q=[id,...rest].join('/');try{q=decodeURIComponent(q)}catch{}searchPage(q.slice(0,130));break}
   case 'question':{
    const c=STUDY.find(a=>a.id===id),q=c?.quiz?.[+rest[0]];
    if(!q)return false;
    showChapter(c);$('chapterQuiz')?.jumpTo?.(+rest[0]);requestAnimationFrame(()=>$('question-'+q.n)?.scrollIntoView({block:'center'}));break
   }
   default:return false
  }
  return true
 }
 return {init,record,restore,routeView,homeCards,nav,reviewBtn,scorePanel,runIds,original:q=>lookup.get(q)?.x,caption:q=>lookup.has(q)?label(lookup.get(q)):'Practice'};
}

