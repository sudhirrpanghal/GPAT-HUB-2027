/* All interactions use local study records. Timed papers are never part of quick review. */
'use strict';
const uiPaths={
  groups:'M8 3h8v5H8zm-6 13h7v5H2zm13 0h7v5h-7zm-3-8v4m-7 4v-4h14v4',
  molecule:'M12 2l8 5v10l-8 5-8-5V7Zm-5 7v6m4 3 6-3m0-6-5-3',
  book:'M12 6C8 3 5 3 2 4v15c4-1 7-1 10 1 3-2 6-2 10-1V4c-3-1-6-1-10 2v14',
  clock:'M21 12a9 9 0 1 1-18 0 9 9 0 1 1 18 0ZM12 7v5l3 2',
  saved:'M5 4a1 1 0 0 1 1-1h12a1 1 0 0 1 1 1v17l-7-5-7 5Z',
  arrow:'M4 12h16m-7-7 7 7-7 7',
  streak:'M12 2v5m0 10v5M2 12h5m10 0h5M5 5l3 3m8 8 3 3m0-14-3 3m-8 8-3 3',
  moon:'M20.8 13A9 9 0 0 1 11 3.1 9 9 0 1 0 20.8 13Z',
  search:'M17 10a7 7 0 1 1-14 0 7 7 0 0 1 14 0Zm-2 5 6 6',
  bolt:'M14 2 4 14h7l-1 8 10-13h-7z',
  aim:'M21 12a9 9 0 1 1-9-9m5 9a5 5 0 1 1-5-5m0 5 6-6m0 0V3l3-1-1 4Z',
  stack:'m2 7 10-5 10 5-10 5Zm0 5 10 5 10-5M2 17l10 5 10-5',
  tick:'M4 12l5 5L20 6',
  close:'M6 6l12 12M6 18 18 6',
  sort:'M4 6h16M4 12h11M4 18h7',
  cal:'M4 5h16v16H4ZM4 10h16M8 3v4m8-4v4M8 14h1m3 0h1m3 0h1M8 17h1m3 0h1'
};
function ico(name,size=18){
  return `<svg width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round" stroke-linecap="round" aria-hidden="true" focusable="false"><path d="${uiPaths[name]}"/></svg>`;
}
function themeIcon(){
 const dark=state.theme==='dark';
 $('themeBtn').innerHTML=ico(dark?'streak':'moon',20);
 $('themeBtn').title=dark?'Use light theme':'Use dark theme';
 $('themeBtn').setAttribute('aria-label',$('themeBtn').title);
}
function initStudioHeader(){
  $('homeBtn').innerHTML='<span class="brand-mark">Rx</span><span class="brand-name">GPAT <span>Study Studio</span></span>';
  for (const [id,icon,label] of [['libraryBtn','book','Study library'],['compoundNav','molecule','Compounds'],['classNav','groups','Drug classes'],['examNav','clock','Timed CBT'],['savedBtn','saved','Saved']]){
    $(id).innerHTML=ico(icon,17)+'<span>'+label+'</span>';
  }
  $('libraryBtn').onclick=()=>go('home');
  $('compoundNav').onclick=()=>go('compounds');
  $('classNav').onclick=()=>go('classes');
  $('findAll').innerHTML=ico('search',19);
  themeIcon();
  document.addEventListener('keydown',ev=>{
    if(ev.key==='/'&&!ev.metaKey&&!ev.ctrlKey&&!ev.altKey&&!ev.target.matches('input,textarea,select,[contenteditable]')&&!route().startsWith('exam/')&&!$('reviewBox').open&&!$('phDialog')?.open&&!$('dailyDialog').open){
      ev.preventDefault();$('globalInput').focus();$('globalInput').select();
    }
  });
}
const subjectRows=[
 ['core','Core subjects',['u1','u2','u3','u4']],
 ['extra','Additional subjects',['informatics','biotech','biostats','research','awareness']],
 ['tools','Study resources',['syllabus','u5','strategy']]
];
const recommended=[['c20','Physical Chemistry'],['c21','Organic Chemistry'],['c22','Pharmaceutical Analysis'],['c23','Biochemistry'],['c24','Medicinal Chemistry'],['c3','Physical Pharmacy'],['c7','Biopharmaceutics & Pharmacokinetics']];
const chapterLabel=title=>title.replace(/^Chapter\s+\d+\s+/i,'');
function chapterQuestions(){
  const items=[];
  for (const c of STUDY) for (const q of c.quiz||[]){
    if(q.o && Object.hasOwn(q.o,q.a) && q.q && Object.keys(q.o).length>=2)
      items.push({c,q,chosen:state.quiz?.[c.id]?.[q.n]});
  }
  return items;
}
function smallRing(n){
  return `<span class="progress-glyph"><svg width="44" height="44" viewBox="0 0 44 44" aria-hidden="true">
    <circle cx="22" cy="22" r="18" stroke="var(--soft)" fill="none" stroke-width="4"/>
    <circle class="live-arc" cx="22" cy="22" r="18" stroke="var(--teal)" fill="none" stroke-width="4" transform="rotate(-90 22 22)" stroke-linecap="round" stroke-dasharray="113.098" stroke-dashoffset="${113.098*(1-n/100)}" opacity="${n?1:0}"/></svg><b>${n}%</b></span>`;
}
function subjectCard(u,i,group){
  const done=doneCount(u),n=u.chapters.length,pc=percent(done,n);
  const title=group==='core'?'Core subject':group==='extra'?'Additional subject':'Study resource';
  return `<button type="button" class="tile subject-card style-${(i+(group==='extra'?2:0))%5}" data-go="unit/${u.id}" aria-label="${e(u.title)} · ${done} of ${n} complete">
    <span class="art-row"><span class="tile-icon" aria-hidden="true">${StudioMotion.symbol(u.id)}</span><span class="s-index">${title} · ${String(i+1).padStart(2,'0')}</span><span class="open-link">${ico('arrow',17)}</span></span>
    <h3>${e(u.title)}</h3><p>${e(u.desc)}</p>
    <span class="unit-progress"><span>${n} ${n===1?'section':'sections'}</span><span>${pc}% complete</span></span>${progress(pc)}</button>`;
}
function pillBar(id,opts,label){
  return `<div class="segments" id="${id}" role="group" aria-label="${label}">${opts.map(([v,l],i)=>`<button type="button" data-filter="${v}" aria-pressed="${i===0}">${e(l)}</button>`).join('')}</div>`;
}
function subjects(){
 const last=STUDY.find(c=>c.id===state.last),now=new Date(),hours=now.getHours();
 const part=hours<12?'morning':hours<17?'afternoon':'evening';
 const day=now.toLocaleDateString('en-GB',{weekday:'long',day:'numeric',month:'long'});
 const items=chapterQuestions(),attempted=items.filter(x=>x.chosen!==undefined),wrong=attempted.filter(x=>x.chosen!==x.q.a);
 const done=STUDY.filter(x=>state.done.includes(x.id)).length,pc=percent(done,STUDY.length);
 const correct=attempted.length-wrong.length;
 const destination=last?'chapter/'+last.id:'unit/syllabus';
 app.innerHTML=`<main class="container dashboard">
  <section class="hero hero-library">
    <div class="welcome">
      <div class="eyebrow today">${ico('cal',15)}${day}</div>
      <h1>Good <em>${part}.</em></h1>
      <p>${last?'Continue with <strong>'+e(chapterLabel(last.title))+'</strong>.':'Start with the GPAT syllabus or choose a subject below.'}</p>
      <div class="hero-actions"><button data-go="${destination}">${last?'Resume reading':'Open syllabus'}${ico('arrow')}</button>
      <button class="secondary" id="quickPractice">${ico('bolt',17)} Quick practice</button></div>
      <button data-go="compounds" class="openAtlas">${ico("molecule",17)} Browse ${COMPOUNDS.length} compounds</button> <button class="openAtlas classJump" data-go="classes">${ico("groups",17)} Drug classes ${ico("arrow",15)}</button>
    </div>
    ${MoleculeLab.markup()}
  </section>
  <section class="study-strip" aria-label="Personal progress">
   <button id="seeProgress" title="View progress by subject">${smallRing(pc)}<span><small>Study progress</small><b>${done} <em>of ${STUDY.length} sections</em></b></span>${ico('arrow',15)}</button>
   <button id="seeAttempts" title="Practise chapter questions"><span class="stat-icon">${ico('stack',22)}</span><span><small>Chapter questions</small><b>${fmt(attempted.length)} <em>of ${fmt(items.length)} tried</em></b></span>${ico('arrow',15)}</button>
   <button id="seeMistakes" title="${wrong.length?'Review mistakes':'Start a practice round'}"><span class="stat-icon gold">${ico('aim',22)}</span><span><small>Quiz accuracy</small><b>${attempted.length?percent(correct,attempted.length)+'%':'—'} <em>${wrong.length?wrong.length+' to review':attempted.length?'All correct':'No attempts yet'}</em></b></span>${ico('arrow',15)}</button>
   <button data-go="saved" title="Open saved study material"><span class="stat-icon blue">${ico('saved',20)}</span><span><small>Bookmarks</small><b>${state.bookmarks.filter(id=>C[id]&&!TIMED_ONLY.has(id)).length} <em>saved</em></b></span>${ico('arrow',15)}</button>
  </section>
  <div class="library-head"><h2>Study library</h2>${pillBar('subjectsFilter',[['all','All'],['core','Core subjects'],['extra','Additional'],['tools','Resources']],'Show subjects')}</div>
  ${subjectRows.map(([id,label,units])=>`<section class="subject-group" data-category="${id}" aria-label="${label}"><h3 class="group-title ${id==='core'?'only-sr':''}">${label}</h3>
    <div class="grid subject-grid">${units.map((u,i)=>subjectCard(U[u],i,id)).join('')}</div></section>`).join('')}
  <section class="subject-group" data-category="tools"><h3 class="group-title">Specialist chapters</h3>
    <div class="specialist-grid">${recommended.map(([id,title])=>`<button data-go="chapter/${id}">${e(title)}${ico('arrow',15)}</button>`).join('')}</div></section>
  <button class="exam-banner" data-go="exams"><div><div class="eyebrow">Timed CBT</div><h2>Examination portal</h2><p>${Object.keys(EXAMS).length} practice sets with a timer, review flags and results</p></div><span>View papers ${ico('arrow')}</span></button>
  ${foot()}</main>`;
  $('seeProgress').onclick=progressBoard;
  $('quickPractice').onclick=$('seeAttempts').onclick=()=>practiceSetup(false);
  $('seeMistakes').onclick=()=>practiceSetup(!!wrong.length);
  selectFilter('subjectsFilter',v=>{
    app.querySelectorAll('[data-category]').forEach(s=>s.hidden=v!=='all'&&s.dataset.category!==v);
    entryMotion('.subject-group:not([hidden]) .subject-card');
  });
}
function selectFilter(id,choose){
 $(id).onclick=ev=>{
   const el=ev.target.closest('[data-filter]');if(!el)return;
   $(id).querySelectorAll('button').forEach(b=>b.setAttribute('aria-pressed',String(b===el)));
   choose(el.dataset.filter);
 };
}
function entryMotion(selector){
 if(StudioMotion.still())return;
 [...app.querySelectorAll(selector)].slice(0,8).forEach((el,i)=>el.animate?.([{opacity:.2,transform:'translateY(7px)'},{opacity:1,transform:'translateY(0)'}],{duration:230,easing:'ease-out',delay:(i%4)*32,fill:'backwards'}));
}
function pop(title,body){
 const box=$('reviewBox');
 box.innerHTML=`<div class="box-head"><h2 id="boxTitle">${e(title)}</h2><button id="closeBox" aria-label="Close">${ico('close',20)}</button></div><div class="box-body" id="boxBody">${body}</div>`;
 if(!box.open)box.showModal();
 $('closeBox').onclick=()=>box.close();
 box.scrollTop=0;
 $('closeBox').focus({preventScroll:true});
}
function progressBoard(){
 const rows=subjectRows.flatMap(x=>x[2]).map(id=>{
  const u=U[id],n=u.chapters.length,d=doneCount(u);
  return `<button data-jump="unit/${id}" class="progress-line"><span>${e(u.title)}</span><b>${d} / ${n}</b>${progress(percent(d,n))}</button>`;
 }).join('');
 pop('Progress by subject',`<p>Open a subject to continue. Mark a section complete in the reader to update these totals.</p>${rows}`);
}
function practiceSetup(misses){
 const all=chapterQuestions(),available=misses?all.filter(x=>x.chosen!==undefined&&x.chosen!==x.q.a):all;
 const groups=subjectRows.flatMap(r=>r[2]).filter(id=>available.some(x=>x.c.unit===id));
 pop(misses?'Review mistakes':'Quick practice',`<p>${misses?'Try the questions you missed in the chapter quizzes.':'Get a random set of chapter questions with feedback after every answer.'} Practice rounds leave your first-attempt scores unchanged.</p>
 <label class="exam-input">Subject<select id="roundUnit"><option value="all">All subjects</option>${groups.map(id=>`<option value="${id}">${e(U[id].title)}</option>`).join('')}</select></label>
 <label class="exam-input">Questions<select id="roundCount"></select></label>
 <div class="start-line"><span id="poolInfo" aria-live="polite"></span><button class="primary" id="startRound">Start round ${ico('arrow',16)}</button></div>`);
 let pool=[];
 function sync(){
   pool=available.filter(x=>$('roundUnit').value==='all'||x.c.unit===$('roundUnit').value);
   const counts=[...new Set([5,10,15].map(x=>Math.min(x,pool.length)))];
   $('roundCount').innerHTML=counts.map(n=>`<option>${n}</option>`).join('');
   $('startRound').disabled=!pool.length;$('poolInfo').textContent=fmt(pool.length)+' available';
 }
 $('roundUnit').onchange=sync;sync();
 $('startRound').onclick=()=>{
   for(let i=pool.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[pool[i],pool[j]]=[pool[j],pool[i]]}
   practiceRound(pool.slice(0,Number($('roundCount').value)));
 };
}
function practiceRound(items){
 if(!items.length)return;
 let pos=0;
 const misses=[];
 function step(){
   const item=items[pos],{q,c}=item;
   pop('Quick practice',`<div class="round-top"><span>${e(U[c.unit].title)}</span><b>${pos+1} / ${items.length}</b></div>${progress(percent(pos,items.length))}
   <h3>${e(q.q)}</h3>${qvisual(q)}<div class="quiz-options" id="roundOptions">${Object.entries(q.o).map(([a,t])=>`<button type="button" class="quiz-option" data-pick="${e(a)}"><span>${e(a.toUpperCase())}</span><div>${e(t)}</div></button>`).join('')}</div>
   <div id="roundNote" aria-live="polite"></div>
   <div class="start-line"><small>${e(chapterLabel(c.title))}</small><button class="primary" id="roundNext" disabled>${pos+1===items.length?'Results':'Next'} ${ico('arrow',16)}</button></div>`);
   let answered=false;
   $('roundOptions').onclick=ev=>{
    const selected=ev.target.closest('[data-pick]');if(!selected||answered)return;
    answered=true;
    const correct=selected.dataset.pick===q.a;
    if(!correct)misses.push(item);
    $('roundOptions').querySelectorAll('button').forEach(btn=>{
      btn.disabled=true;
      if(btn.dataset.pick===q.a)btn.classList.add('correct');
      else if(btn===selected)btn.classList.add('incorrect');
    });
    const note=$('roundNote');
    note.innerHTML=`<div class="quiz-feedback ${correct?'good':'bad'}"><strong>${correct?'Correct':'Incorrect'} · ${e(q.a.toUpperCase())}. ${e(q.o[q.a])}</strong>${q.explanation||q.ref?`<p>${e(q.explanation||q.ref)}</p>`:''}</div>`;
    StudioMotion.feedback(note);
    $('roundNext').disabled=false;
    $('roundNext').focus({preventScroll:true});
    note.scrollIntoView({block:'nearest',behavior:StudioMotion.scrollMode()});
   };
   $('roundNext').onclick=()=>{if(!answered)return;if(++pos<items.length)step();else finish()};
 }
 function finish(){
   const n=items.length-misses.length;
   pop('Round complete',`<div class="round-finish">${smallRing(percent(n,items.length))}<h3>${n} of ${items.length} correct</h3><p>${misses.length?'Try the missed questions again or open the chapters below.':'You answered every question correctly.'}</p></div>
    <div class="round-actions">${misses.length?'<button class="primary" id="again">Retry missed</button>':''}<button id="another">New round</button><button id="endRound">Done</button></div>
    ${[...new Set(misses.map(x=>x.c.id))].map(id=>`<button class="progress-line" data-jump="chapter/${id}">${e(chapterLabel(C[id].title))} ${ico('arrow')}</button>`).join('')}`);
   if(misses.length)$('again').onclick=()=>practiceRound(misses);
   $('another').onclick=()=>practiceSetup(false);$('endRound').onclick=()=>$('reviewBox').close();
 }
 step();
}

function paperBrowser(){
 const labels=['papers','models','models','niper','niper','gate','other'];
 const opts=[['all','All papers'],['papers','GPAT PYQs'],['models','Models'],['niper','NIPER'],['gate','GATE'],['other','Other']];
 app.innerHTML=`<main class="container test-library">${crumb()}
 <section class="hero hero-tests"><div class="eyebrow">Timed CBT · ${Object.keys(EXAMS).length} sets</div><h1>Examination portal</h1>
 <p>Set a timer, mark questions for review and check your answers after you submit.</p>
 <div class="hero-actions">${exam&&EXAMS[exam.key]?`<button data-go="${exam.finished?'examresult':'exam'}/${exam.key}">${exam.finished?'Last result':'Resume saved examination'} ${ico('arrow')}</button>`:''}<button class="secondary" data-go="home">Study library</button></div></section>
 <div class="paper-filter">${pillBar('paperTypes',opts,'Filter timed sets')}<label>${ico('search',17)}<input id="paperSearch" type="search" aria-label="Find an exam by name or year" placeholder="Find a paper or year"></label></div>
 <div class="paper-info"><strong id="paperTotal" aria-live="polite">${Object.keys(EXAMS).length} sets</strong><details><summary>About these papers</summary><p>The 2013–2024 papers have 125 questions each, including both 2023 shifts. The 2025 compilation has 114 and the 2026 compilation has 124. Each scored answer earns 4 marks if correct or loses 1 if incorrect. Blank and unscored questions carry no penalty.</p></details></div>
 ${examGroups.map((g,i)=>`<section data-papers="${labels[i]}"><div class="sectionhead"><h2>${e(g)}</h2></div><div class="grid">${orderedExamEntries(g).map(([k,x])=>examTile(k,x)).join('')}</div></section>`).join('')}
 <div id="noPapers" class="empty" hidden>No papers match these filters. <button id="clearFilters">Clear filters</button></div>${foot()}</main>`;
 let selected='all';
 function filter(){
   const words=$('paperSearch').value.toLowerCase().trim().split(/\s+/);
   let total=0;
   app.querySelectorAll('[data-papers]').forEach(group=>{
     let count=0;
     const current=selected==='all'||group.dataset.papers===selected;
     group.querySelectorAll('.exam-tile').forEach(tile=>{
       const title=tile.querySelector('h3').textContent.toLowerCase();
       tile.hidden=!current||!words.every(w=>title.includes(w));
       if(!tile.hidden)count++;
     });
     group.hidden=!count;total+=count;
   });
   $('paperTotal').textContent=total+(total===1?' set':' sets');$('noPapers').hidden=!!total;
 }
 selectFilter('paperTypes',v=>{selected=v;filter();entryMotion('.exam-tile:not([hidden])')});
 $('paperSearch').oninput=filter;
 $('clearFilters').onclick=()=>{$('paperSearch').value='';$('paperTypes').querySelector('button').click();$('paperSearch').focus()};
}
function resultBars(right,wrong,n,unscored=0){
  const groups=[['correct','Correct',right],['wrong','Incorrect',wrong],['unanswered','Unanswered',n-right-wrong-unscored]];
  if(unscored)groups.push(['unscored','Unscored',unscored]);
  return `<div class="score-details" id="scoreDetails"><div class="summary-row"><h2>Answer breakdown</h2><button data-review="all" aria-pressed="true">All ${n}</button></div>
  <div class="distribution" aria-hidden="true">${groups.map(([k,l,v])=>`<i data-type="${k}" style="width:${v/n*100}%"></i>`).join('')}</div>
  <div class="score-buttons">${groups.map(([k,l,v])=>`<button data-review="${k}" aria-pressed="false"><i data-type="${k}"></i><span>${l}</span><strong>${v}</strong></button>`).join('')}</div></div>`;
}
function resultActions(){
 const box=$('scoreDetails'),selector=$('reviewFilter');
 const update=()=>{
   box.querySelectorAll('[data-review]').forEach(b=>b.setAttribute('aria-pressed',String(selector.value===b.dataset.review)));
   box.querySelectorAll('.distribution i').forEach(b=>b.classList.toggle('dim',selector.value!=='all'&&selector.value!==b.dataset.type));
 };
 selector.addEventListener('change',update);
 box.onclick=event=>{
   const b=event.target.closest('[data-review]');if(!b)return;
   selector.value=b.dataset.review;selector.onchange();update();
   box.scrollIntoView({block:'start',behavior:StudioMotion.scrollMode()});
   entryMotion('#examReview > div');
 };
}
let releaseLab=()=>{},releaseReader=()=>{};
function readerMeter(){
 const paper=$('paper'),track=$('readMeter');
 if(!paper||!track)return ()=>{};
 track.hidden=false;
 let repaint=0;
 function frame(){
   repaint=0;
   const rect=paper.getBoundingClientRect();
   const head=document.querySelector('header.top').getBoundingClientRect().bottom;
   const ratio=Math.max(0,Math.min(1,(window.innerHeight-rect.top)/Math.max(rect.height,1)));
   track.firstElementChild.style.transform=`scaleX(${ratio})`;
   document.documentElement.style.setProperty('--nav-h',Math.round(head)+'px');
 }
 function request(){if(!repaint)repaint=requestAnimationFrame(frame)}
 window.addEventListener('scroll',request,{passive:true});window.addEventListener('resize',request);
 const observer='ResizeObserver' in window?new ResizeObserver(request):null;
 observer?.observe(paper);request();
 return ()=>{cancelAnimationFrame(repaint);observer?.disconnect();window.removeEventListener('scroll',request);window.removeEventListener('resize',request);track.hidden=true};
}
function bindWorkspace(view){
 releaseLab();releaseReader();releaseLab=releaseReader=()=>{};
 if(view==='classes')releaseLab=PharmDesk.mount();
 else if(view==='compounds')releaseLab=CompoundDesk.mount();
 else if($('lab'))releaseLab=DailyDrug.home();
 if($('reader'))releaseReader=readerMeter();
 const target=view==='classes'?'classNav':view==='compounds'?'compoundNav':view==='saved'?'savedBtn':view.startsWith('exam')?'examNav':'libraryBtn';
 for(const k of ['savedBtn','examNav','libraryBtn','compoundNav','classNav']){
   if(target===k)$(k).setAttribute('aria-current','page');
   else $(k).removeAttribute('aria-current');
 }
 const box=$('reviewBox');
 if(box.open)box.close();
 box.onclick=ev=>{
   const jump=ev.target.closest('[data-jump]');
   if(jump){box.close();go(jump.dataset.jump)}
   if(ev.target===box){
     const r=box.getBoundingClientRect();
     if(ev.clientX<r.left||ev.clientX>r.right||ev.clientY<r.top||ev.clientY>r.bottom)box.close();
   }
 };
}
