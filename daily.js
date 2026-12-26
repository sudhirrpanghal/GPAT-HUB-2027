/* GPAT Study Studio | One shared calendar, one automatic visit per browser and IST day. */
const DailyDrug=(()=>{
 'use strict';
 const maps=new Map(COMPOUNDS.map(m=>[m.cid,m]));
 const D=86400000,offset=19800000,storage='gpat-daily-seen-v1';
 const start=Date.parse(document.documentElement.dataset.drugStart+'T00:00:00Z')/D;
 const dd=id=>document.getElementById('dd-'+id),dialog=document.getElementById('dailyDialog');
 const name=id=>DRUG_NOTES[id]?.name||maps.get(id)?.name;
 const schedule=(now=Date.now())=>{
  const day=Math.floor((now+offset)/D);
  const index=((day-start)%DAILY_ORDER.length+DAILY_ORDER.length)%DAILY_ORDER.length;
  return {day,index,id:DAILY_ORDER[index]};
 };
 let seenHere=null,modelOff=null,homeRefresh=null,card=null,interval=null,deadline=0,remaining=0,returnTo=null,track=[],pending=false;
 function seen(day){
  if(seenHere===day)return true;
  try{return localStorage.getItem(storage)===String(day)}catch{try{return sessionStorage.getItem(storage)===String(day)}catch{return false}}
 }
 function remember(day){
  seenHere=day;
  try{localStorage.setItem(storage,String(day))}catch{try{sessionStorage.setItem(storage,String(day))}catch{}}
 }
 function home(){
  const viewer=MoleculeLab.mount($,go,StudioMotion.still);
  let prior;
  homeRefresh=()=>{
   const s=schedule();
   if(prior===s.day)return;
   prior=s.day;
   viewer.update([maps.get(s.id),...COMPOUNDS.filter(m=>m.cid!==s.id)]);
   const btn=$('dayHome');
   btn.innerHTML=ico('cal',15)+`<span>Drug of the day</span><strong>${e(name(s.id))}</strong>`+ico('arrow',14);
   btn.setAttribute('aria-label','Open drug of the day, '+name(s.id));
   btn.onclick=()=>open(schedule().id);
   const date=$('app').querySelector('.welcome .today');
   const now=new Date();
   date.innerHTML=ico('cal',15)+now.toLocaleDateString('en-GB',{weekday:'long',day:'numeric',month:'long',timeZone:'Asia/Kolkata'});
  };
  homeRefresh();
  return ()=>{homeRefresh=null;viewer()};
 }
 function stop(){clearInterval(interval);interval=null;deadline=0;remaining=0}
 function hold(){
  if(!interval&&!remaining)return;
  stop();dd('clock').hidden=true;dd('line').hidden=true;
 }
 function countdown(ms){
  remaining=ms;
  if(document.hidden)return;
  deadline=performance.now()+ms;
  function tick(){
   remaining=Math.max(0,deadline-performance.now());
   if(!remaining){close();return}
   dd('seconds').textContent=Math.ceil(remaining/1000)+'s';
   dd('bar').style.transform='scaleX('+(remaining/10000)+')';
  }
  interval=setInterval(tick,55);tick();
 }
 function clear(){
  stop();modelOff?.();modelOff=null;card=null;track=[];
  document.documentElement.classList.remove('dd-active');
  dialog.replaceChildren();
 }
 function close(routeChange=false){
  if(!dialog.open)return;
  const hook=returnTo;
  dialog.close();clear();returnTo=null;
  if(!routeChange){
   if(route().startsWith('drug/')){try{history.replaceState(history.state,'','#home')}catch{}}
   if(hook?.isConnected)hook.focus({preventScroll:true});
  }
 }
 function beforeRender(){if(dialog.open)close(true)}
 function visit(view,id){
  const today=schedule();
  if(view==='drug'&&DRUG_NOTES[id]){
   pending=false;remember(today.day);open(+id);return;
  }
  if(view==='exam'||view==='examstart'||view==='examresult'||(exam&&!exam.finished&&exam.deadline>Date.now()))return;
  if(document.hidden){pending=true;return}
  pending=false;
  if(seen(today.day)||dialog.open||document.querySelector('dialog[open]'))return;
  open(today.id,true);
 }
 function checkDay(){
  const current=schedule();
  homeRefresh?.();
  if(document.hidden)return;
  if(dialog.open)return;
  if(pending||!seen(current.day)){
   const [v,id]=route().split('/');
   if(v!=='drug')visit(v,id);
  }
 }
 document.addEventListener('visibilitychange',()=>{
  if(document.hidden&&interval){remaining=Math.max(1,deadline-performance.now());clearInterval(interval);interval=null}
  else if(!document.hidden&&remaining&&!interval&&dialog.open)countdown(remaining);
  if(!document.hidden)checkDay();
 });
 window.addEventListener('pageshow',ev=>{if(ev.persisted)checkDay()});
 function midnight(){
  setTimeout(()=>{if(!document.hidden)checkDay();midnight()},D-(Date.now()+offset)%D+100);
 }
 midnight();
 function info(id){
  const m=maps.get(id),n=DRUG_NOTES[id],o=PHARMA.compoundMoA[id],c=PHARMA.items[o.classId];
  return {id,m,n,o,c,title:name(id),group:n.group||c.title,fx:n.effects||n.classEffects||[c.common.replace(/\.?$/,'.'),c.alert].join(' ')};
 }
 function related(z){
  if(!z.n.related.length)return '';
  return `<h3>Compare with</h3><div class="dd-rel">${z.n.related.map(([id,label])=>`<button data-peer="${id}"><span><strong>${e(name(id))}</strong><small>${e(label)}</small></span>${ico('arrow',15)}</button>`).join('')}</div>`
 }
 function overview(z){
  const {n,o,c,fx}=z,trip=Explore.journeyFor(z.id);
  return `<div class="dd-headline"><h3>Mechanism of action</h3>${o.kind==='class'?'<small>Shared class mechanism</small>':''}</div>
    <ol class="dd-steps">${o.steps.map((s,i)=>`<li><b>0${i+1}</b>${e(s)}</li>`).join('')}</ol>
    <p>${e(o.text)}</p>
    ${trip?`<div class="dd-rel"><button data-route="explore/journey/${trip}"><span><strong>Follow ${e(z.title)} in 3D</strong><small>Drug journey · 6 stages and 5 questions</small></span>${ico('arrow',15)}</button></div>`:''}
    <div class="dd-pair"><section><h3>${ico('aim',17)} ${n.classUse?'Typical class uses':'Therapeutic use'}</h3><p>${e(n.use)}</p></section>
    <section><h3>${ico('streak',16)} ${n.effects?'Adverse effects':'Class effects & risks'}</h3><p>${e(fx)}</p></section></div>`;
 }
 function structure(z){
  const {m,n}=z;
  return `<h3>${n.classSAR?'Structure–activity relationship of the class':'Structure–activity relationship'}</h3><p>${e(n.sar)}</p>
   <div class="dd-elements">${[...new Set(m.atoms.map(a=>a[0]))].map(k=>`<span><i style="background:${MoleculeLab.colours[k][2]}"></i>${MoleculeLab.names[k]} · ${m.atoms.filter(a=>a[0]===k).length}</span>`).join('')}</div>
   <small>Hydrogens are implicit in the 3D model.${m.note?' '+e(m.note):''}</small>
   <div class="dd-compare">${related(z)}<small>These comparisons are for study. The medicines may have different uses and risks.</small></div>`
 }
 function sources(z){
  const {m,c,o,n}=z,refs=new Map();
  const add=(label,u)=>{if(/^https:\/\//.test(u||'')&&!refs.has(u))refs.set(u,label)};
  add('PubChem · CID '+m.cid,'https://pubchem.ncbi.nlm.nih.gov/compound/'+m.cid);
  for(const [l,u] of [...o.sources,...(c?.sources||[])])add(l,u);
  if(n.extra)add('Further reading',n.extra);
  for(const ref of (c?.read||[]).slice(0,2)){const x=PHARMA.refs[ref];if(x)add(x[0],x[1])}
  add('Search product labels','https://dailymed.nlm.nih.gov/dailymed/search.cfm?query='+encodeURIComponent(z.title));
  return `<h3>Sources & further reading</h3><div class="dd-sources">${[...refs].map(([u,l])=>`<a href="${e(u)}" target="_blank" rel="noopener noreferrer"><span>${e(l)}<small>${e(new URL(u).hostname.replace('www.',''))}</small></span>↗</a>`).join('')}</div>
   <small>Study notes include historical and investigational agents. Class effects vary by drug. Check current local product information before clinical use.</small>`;
 }
 function recall(z){
  const seed=DAILY_ORDER.indexOf(z.id),choices=[z.o.steps[0]],right=seed%4;
  for(let k=1;choices.length<4&&k<DAILY_ORDER.length;k++){
   const alt=info(DAILY_ORDER[(seed+37*k)%DAILY_ORDER.length]);
   if(alt.c?.group!==z.c?.group&&!choices.includes(alt.o.steps[0]))choices.push(alt.o.steps[0]);
  }
  choices[0]=choices[right];choices[right]=z.o.steps[0];
  return {text:'Which of these best matches the action of '+z.title+'?',options:choices,answer:right,explanation:z.o.text};
 }
 function quiz(z,i=0){
  const {qs,match}=z.n;
  const list=qs.map(([k,j])=>({paper:EXAMS[k].title,q:paperQuestion(k,j)}));
  list.push({q:recall(z),paper:'Quick recall'});
  const {q,paper}=list[i],isPast=i<qs.length;
  return `<div class="dd-quiz" data-index="${i}"><div class="dd-headline"><h3>${isPast?e(paper)+' · Q'+q.n:'Quick recall'}</h3><small>${isPast?(match?'Class match · '+e(match):'Previous-year question'):'Original practice'}</small></div>
   <p>${pyqCopy(q,q.text.replace(/::/g,':'))}</p>${pyqVisual(q)}
   <div class="dd-answers">${q.options.map((s,j)=>`<button data-choice="${j}"><b>${'ABCDE'[j]}</b><span>${pyqCopy(q,s,j)}</span></button>`).join('')}</div>
   <div id="dd-feedback" role="status"></div>
   <div class="dd-pages">${list.length>1?list.map(({q,paper},j)=>`<button data-q="${j}" aria-pressed="${j===i}">${j===qs.length?'Recall':(match?'Class PYQ ':'PYQ ')+(j+1)}</button>`).join(''):'<small>No linked past question. This is a new revision exercise.</small>'}</div></div>`
 }
 async function answer(i){
  const z=card,j=+dialog.querySelector('.dd-quiz').dataset.index,p=z.n.qs[j];
  const q=p?paperQuestion(...p):recall(z),view=dialog.querySelector('.dd-quiz');
  // Keys for past questions stay on the server until the user answers.
  if(p&&(!await checkChoice(q,i)||!view.isConnected))return;
  for(const btn of dialog.querySelectorAll('[data-choice]')){
   btn.disabled=true;
   if(+btn.dataset.choice===q.answer)btn.classList.add('dd-right');
   else if(+btn.dataset.choice===i)btn.classList.add('dd-wrong');
  }
  const txt=q.explanation||q.tip||'';
  dd('feedback').innerHTML=`<strong>${!gradeable(q)?'Unscored question':(q.answer===i?'Correct':'Answer')+' · '+'ABCDE'[q.answer]}</strong>${txt?' '+e(txt):''}`;
  const feedback=dd('feedback'),foot=dialog.querySelector('.dd-footer'),body=dd('body');
  const edge=Math.min(foot.getBoundingClientRect().top,dialog.getBoundingClientRect().bottom)-10;
  const delta=feedback.getBoundingClientRect().bottom-edge;
  if(delta>0)(body.scrollHeight>body.clientHeight?body:dialog).scrollTop+=Math.min(delta,feedback.getBoundingClientRect().top-dialog.querySelector('.dd-tabs').getBoundingClientRect().bottom-12);
 }
 function section(k,num=0){
  const panels=[overview,structure,quiz,sources];
  dd('body').innerHTML=panels[k](card,num);
  for(const b of dialog.querySelectorAll('[data-pane]'))b.setAttribute('aria-pressed',String(+b.dataset.pane===k));
  dd('body').scrollTop=0;
  if(dialog.scrollTop>0){
   const target=dialog.querySelector('.dd-tabs').offsetTop-dialog.querySelector('.dd-strip').offsetHeight;
   if(target>0&&target<dialog.scrollTop)dialog.scrollTop=target;
  }
 }
 function open(id,timed=false){
  if(!DRUG_NOTES[id])return;
  if(!dialog.open){returnTo=document.activeElement;track=[]}
  modelOff?.();stop();
  const z=card=info(id),{m,n,title,group,c}=z,s=schedule(),daily=id===s.id;
  const html=MoleculeLab.markup(true).replaceAll('id="','id="dd-').replace('aria-describedby="molKeys"','aria-describedby="dd-molKeys"');
  dialog.innerHTML=`<div id="dd-line" ${timed?'':'hidden'}><div id="dd-bar"></div></div>
    <div id="dd-top">
     <div class="dd-strip">
      <span>${ico(daily?'cal':'book',15)} ${daily?'Drug of the day':'Drug profile'} <b>· &nbsp;${String(DAILY_ORDER.indexOf(id)+1).padStart(3,'0')} / ${DAILY_ORDER.length}</b></span>
      <button id="dd-clock" ${timed?'':'hidden'}>${ico('clock',15)} <span id="dd-seconds">10s</span> · Keep open</button>
      <button id="dd-close" aria-label="Close drug profile" autofocus>${ico('close',19)}</button>
     </div>
     <div class="dd-feature">
      <div class="dd-caption">
       <h2 id="dd-name" ${title.length>14?'data-long':''}>${e(title)}</h2>
       <div class="dd-formula"><span>${e(m.label)}</span><i></i>${m.mass.toFixed(2)} g/mol</div>
       ${c?`<button class="dd-class" data-route="classes/${c.group+1}/moa-${c.id}">${e(group)}${paidTag('classes/'+(c.group+1))} ${ico('arrow',15)}</button>`:`<span class="dd-class">${e(group)}</span>`}
      </div>
      <div class="dd-picture">${html}
       <div class="dd-tools"><div class="dd-view"><button id="dd-view3d" aria-label="3D structure">3D</button><button id="dd-view2d" aria-label="2D structure">2D</button></div>
       <button id="dd-scaleDown" aria-label="Zoom out">−</button><button id="dd-scaleUp" aria-label="Zoom in">+</button>
       <button id="dd-playMol" aria-label="Toggle rotation"></button></div>
      </div>
     </div>
    </div>
    <div class="dd-tabs" role="group" aria-label="Profile sections">${['Overview','Structure & SAR','Practice','Sources'].map((k,i)=>`<button data-pane="${i}">${k}</button>`).join('')}</div>
    <div id="dd-body"></div>
    <div class="dd-footer">
     ${track.length?`<button id="dd-back" aria-label="Back to previous drug">← Back</button>`:''}
     <button id="dd-card" aria-label="Download JPEG revision card"><svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><path d="M12 3v12m-5-5 5 5 5-5M4 15v5h16v-5"/></svg> <span>Save JPEG</span></button>
     <button id="dd-share" aria-label="Copy profile link">${ico('stack',16)}<span>Copy link</span></button>
     <button class="dd-open" data-route="compounds/${m.cid}">Compound <span>library</span> ${ico('arrow',16)}</button>
    </div><div id="dd-notice" hidden role="status"></div>`;
  section(0);
  if(!dialog.open){dialog.showModal();document.documentElement.classList.add('dd-active')}
  else dd('close').focus({preventScroll:true});
  dialog.scrollTop=0;
  modelOff=MoleculeLab.mount(dd,go,StudioMotion.still,{models:[m],changed:()=>{},prefix:'dd-'});
  if(timed){remember(s.day);countdown(10000)}
 }
 function message(t){
  const note=dd('notice');if(!note)return;
  note.textContent=t;note.hidden=false;setTimeout(()=>{if(note.textContent===t)note.hidden=true},2700)
 }
 async function copy(){
  const path='#drug/'+card.id;
  const url=location.protocol==='file:'?path:location.href.split('#')[0]+path;
  try{await navigator.clipboard.writeText(url);message(url===path?'Profile shortcut copied · '+path:'Profile link copied')}
  catch{
   const t=document.createElement('input');t.value=url;t.readOnly=true;t.setAttribute('aria-label','Profile link');
   const note=dd('notice');note.hidden=false;note.replaceChildren(t);t.select();
   if(document.execCommand('copy'))message(url===path?'Profile shortcut copied':'Profile link copied');
  }
 }
 dialog.oncancel=ev=>{ev.preventDefault();close()};
 dialog.addEventListener('pointerdown',ev=>{
  if(ev.target===dialog){
   const r=dialog.getBoundingClientRect();
   if(ev.clientX<r.left||ev.clientX>r.right||ev.clientY<r.top||ev.clientY>r.bottom){close();return}
  }
  if(!ev.target.closest('#dd-clock,#dd-close'))hold();
 });
 dialog.addEventListener('wheel',hold,{passive:true});
 dialog.addEventListener('keydown',ev=>{if(ev.key!=='Escape')hold()});
 dialog.addEventListener('click',ev=>{
  const b=ev.target.closest('button');if(!b)return;
  const d=b.dataset;
  if(b.id==='dd-close')return close();
  hold();
  if(d.route){close();go(d.route)}
  else if(d.pane!==undefined)section(+d.pane);
  else if(d.q!==undefined)section(2,+d.q);
  else if(d.choice!==undefined)answer(+d.choice);
  else if(d.peer){track.push(card.id);open(+d.peer)}
  else if(b.id==='dd-back')open(track.pop());
  else if(b.id==='dd-share')copy();
  else if(b.id==='dd-card')download(card).catch(()=>message('Card could not be saved. Try another browser.'));
 });
 async function download(z){
  const snap=dd('molScene').cloneNode(true);
  snap.style.display='';snap.setAttribute('width',900);snap.setAttribute('height',444);snap.setAttribute('viewBox','0 0 450 222');
  const src='data:image/svg+xml;charset=utf-8,'+encodeURIComponent(new XMLSerializer().serializeToString(snap));
  const img=new Image();img.src=src;await img.decode();await document.fonts.ready;
  const c=document.createElement('canvas');c.width=1350;c.height=3400;
  const ctx=c.getContext('2d'),blue='#103047',teal='#116a68',paper='#fcfcf9';
  let y=0;
  function text(t,size,x,width,color,bold=false,family='Studio Sans'){
   ctx.fillStyle=color;ctx.font=(bold?'700 ':'400 ')+size+'px "'+family+'",sans-serif';ctx.textBaseline='top';
   let l='';
   for(const word of t.split(' ')){
    const next=l?l+' '+word:word;
    if(l&&ctx.measureText(next).width>width){ctx.fillText(l,x,y,width);l=word;y+=size*1.31}else l=next;
   }
   if(l){ctx.fillText(l,x,y,width);y+=size*1.31}
  }
  ctx.fillStyle=paper;ctx.fillRect(0,0,c.width,c.height);
  ctx.fillStyle=blue;ctx.fillRect(0,0,1350,440);
  ctx.drawImage(img,687,53,630,327);
  y=59;text('GPAT STUDY STUDIO     /     DRUG PROFILE',23,62,600,'#f1d18d',true);y+=23;
  text(z.title,z.title.length>16?43:57,62,618,'#fff',false,'Studio Serif');
  y+=10;text(z.m.label+'    ·    '+z.m.mass.toFixed(2)+' g/mol',28,62,590,'#ccdfed');
  y+=14;text(z.group,27,62,610,'#98ebdb',true);y=488;
  for(const [label,info] of [[z.o.kind==='class'?'SHARED CLASS MECHANISM':'MECHANISM OF ACTION',z.o.text],[z.n.classUse?'TYPICAL CLASS USES':'THERAPEUTIC USE',z.n.use],[z.n.effects?'ADVERSE EFFECTS':'CLASS EFFECTS & RISKS',z.fx],[z.n.classSAR?'CLASS STRUCTURE & ACTIVITY':'STRUCTURE & ACTIVITY',z.n.sar]]){
   text(label,25,62,1220,teal,true);y+=9;
   text(info,34,62,1220,blue);y+=34;
  }
  ctx.fillStyle='#d6e4df';ctx.fillRect(62,y,1226,2);y+=32;
  text('PubChem CID '+z.id+'    ·    For exam revision only. Check current product information.',23,62,1220,'#4e6976');y+=30;
  const out=document.createElement('canvas');out.width=1350;out.height=Math.ceil(y);
  out.getContext('2d').drawImage(c,0,0);
  const blob=await new Promise(resolve=>out.toBlob(resolve,'image/jpeg',.94));
  if(!blob)throw new Error('JPEG');
  const a=document.createElement('a');a.href=URL.createObjectURL(blob);a.download='GPAT-'+z.title.replace(/[^A-Za-z0-9]+/g,'-')+'-Revision.jpg';
  dialog.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(a.href),5000);
 }
 return {home,open,visit,beforeRender,schedule};
})();
