/* The three revision chapters use the same reader, quiz records and browser save as the study library. */
'use strict';
const RevisionDesk=(()=>{
 const {chapters,refs}=REVISION16;
 function restore(data){
  if(!data.revision16)return;
  state.revision16={};
  for(const c of chapters){
   const val=data.revision16[c.id];
   if(!val||!Array.isArray(val.known))continue;
   const ids=c.deck.map(r=>r.n);
   state.revision16[c.id]={known:ids.filter(n=>val.known.includes(n)),last:ids.includes(val.last)?val.last:1};
   const answers=data.quiz?.[c.id]||{};
   state.quiz[c.id]=Object.fromEntries(c.quiz.filter(q=>Object.hasOwn(q.o,answers[q.n])).map(q=>[q.n,answers[q.n]]))
  }
 }
 const norm=s=>String(s).normalize('NFKD').toLowerCase().replace(/æ/g,'ae').replace(/β/g,'beta').replace(/['’\u0300-\u036f]/g,'').replace(/[^a-z0-9]+/g,' ').trim();
 const record=r=>Object.entries(r).filter(([k])=>!['color','links','ref','kind','n'].includes(k)).map(x=>x[1]).filter(Boolean).join(' · ');
 for(const c of chapters){
  c.searchText=[c.tagline,c.description,...c.deck.map(record)].join('  •  ');
  c.words=c.searchText.split(/\s+/).length;
  CHAPTERS.push(c);UNITS.find(u=>u.id===c.unit).chapters.push(c.id);
 }
 const circle=(x,y,r,fill,opacity=1)=>`<circle cx="${x}" cy="${y}" r="${r}" fill="${fill}" opacity="${opacity}"/>`;
 const path=(d,color)=>`<path d="${d}" fill="${color}"/>`;
 function emblem(id){
  const shape=id==='toxicology'?`<path d="M90 19q25 16 49 16v34c-2 27-24 46-49 58C65 115 43 96 41 69V35q24 0 49-16Z" fill="#54c7b3" fill-opacity=".14"/><path d="M90 31q19 12 38 13v25c0 17-14 34-38 47-22-12-38-29-38-47V44q20-1 38-13Z" opacity=".65"/><path d="M80 51h20v13h13v19h-13v14H80V83H67V64h13Z" fill="#ffda96" stroke="none"/>`:id==='idtests'?`<g transform="rotate(19 90 72)"><path d="M46 34h34m-30 0v65a13 13 0 0 0 26 0V34m-26 31h26M91 24h34m-30 0v75a13 13 0 0 0 26 0V24m-26 50h26"/><path d="M51 68v31a12 12 0 0 0 24 0V68" fill="#80dfca" stroke="none"/><path d="M96 76v23a12 12 0 0 0 24 0V76" fill="#ffd286" stroke="none"/><path d="M51 43h7m-7 9h7m38-17h7m-7 9h7m-7 9h7"/><circle cx="113" cy="61" r="4"/><circle cx="62" cy="20" r="3"/></g>`:`<g transform="rotate(24 92 72)"><path d="M90 132V40M90 64Q54 36 90 8q35 26 0 56ZM90 84Q44 84 39 39q44 4 51 45ZM90 111Q49 119 32 70q49 3 58 41Z" fill="#79ebc8" fill-opacity=".23"/><path d="M90 84q43 3 51-47-41 4-51 47ZM90 111q45 3 58-45-49 5-58 45Z" fill="#f6d393" fill-opacity=".28"/><path d="M90 84 56 55m34 56L49 82m41 2 34-30m-34 57 41-32M90 40V25" stroke="#f9d998"/></g>`;
  return `<svg class="v-emblem" aria-hidden="true" viewBox="0 0 180 144" fill="none" stroke="#a2e5db" stroke-linejoin="round" stroke-linecap="round" stroke-width="2"><g stroke-opacity=".22" stroke-width="1"><circle cx="90" cy="72" r="66"/><ellipse cx="90" cy="72" rx="92" ry="37" transform="rotate(-26 90 72)"/></g>${circle(152,48,3,'#ffdd9f')}${circle(28,95,2,'#93e3d1')}${shape}</svg>`
 }
 // Vector recognition panels represent appearance, not equipment or laboratory procedures.
 function specimen(r,prefix='show'){
  const uid=prefix+r.n;
  const k=r.kind,c=r.color,seq=(n,fn)=>Array.from({length:n},(_,i)=>fn(i)).join('');
  let art='';
  if(['globules','cells'].includes(k)){
   const cells=seq(5,i=>seq(5,j=>`<ellipse cx="${44+28*j+(i%2)*13}" cy="${30+i*26}" rx="13" ry="12" fill="${k==='cells'?'#ffb3c7':'#c2e3cf'}" opacity=".75" stroke="${k==='cells'?c:'#769e8b'}" stroke-width="1.8"/>`));
   const drops=[[69,63,9],[110,92,14],[112,52,6],[137,75,9],[80,104,6],[130,119,5],[62,89,5],[86,40,7]].map(([x,y,a])=>circle(x,y,a,c)+circle(x-2.5,y-2.5,a/3,'white',.48)).join('');
   art=`<defs><clipPath id="slide16${uid}"><circle cx="100" cy="80" r="59"/></clipPath></defs>${circle(100,80,65,'#fff')}<g clip-path="url(#slide16${uid})">${cells}${k==='globules'?drops:seq(4,i=>seq(5,j=>circle(44+28*j+(i%2)*13,30+i*26,7,c,.44)))}</g><circle cx="100" cy="80" r="60" stroke="#4c777d" stroke-width="2" fill="none"/>`
  }else if(k==='paper'||k==='skin'){
   art=`<g transform="rotate(12 100 80)"><rect x="64" y="19" width="72" height="127" rx="5" fill="#193c4b" opacity=".09"/><rect x="62" y="15" width="72" height="127" rx="5" fill="${k==='paper'?'#f7d663':'#ecdbb9'}"/><path d="M62 66q16 6 36 1t36 0v69q0 6-6 6H68q-6 0-6-6Z" fill="${c}"/>${seq(6,i=>path('M68 '+(75+i*11)+'h60v1h-60Z','#ffffff21'))}</g>`
  }else if(k==='spot'){
   art=`<ellipse cx="100" cy="89" rx="81" ry="48" fill="#88aab1"/><ellipse cx="100" cy="82" rx="82" ry="48" fill="white" stroke="#839fa7" stroke-width="2"/><ellipse cx="100" cy="82" rx="65" ry="33" fill="#ebf0f0"/><ellipse cx="100" cy="86" rx="45" ry="22" fill="${c}"/>${seq(24,i=>circle(100+Math.cos(i*4)*49,85+Math.sin(i*4)*25,1.5+i%3,c,.85))}`
  }else{
   let fluid=['ppt','crystal'].includes(k)?'#ecebd8':k==='ring'?'#faf1ce':k==='layer'?'#ffffff':c;
   let extra='';
   if(['ppt','crystal'].includes(k))extra=path('M72 112q9-5 15-1t14-2q8-4 27 3v36H72Z',c)+seq(45,i=>{let x=79+(17*i)%43,y=68+(i*13)%56,a=i%3+1.2;return k==='ppt'?circle(x,y,a,c,.98):`<rect x="${x}" y="${y}" width="${a*1.6}" height="${a*1.6}" transform="rotate(40 ${x} ${y})" fill="${c}"/>`});
   if(k==='foam')extra=seq(6,i=>seq(6,j=>`<circle cx="${76+9*j+4*(i%2)}" cy="${47+i*8}" r="${4.2+(i+j)%2}" stroke="#71a7a7" fill="#fff"/>`));
   if(k==='ring'||k==='layer')extra=path('M73 52H127V92H73Z',k==='ring'?'#3dada7':c)+`<ellipse cx="100" cy="92" rx="28" ry="5" fill="${c}"/>`;
   art=`<defs><clipPath id="vial16${uid}"><path d="M75 18h50v96a25 25 0 0 1-50 0Z"/></clipPath></defs><ellipse cx="100" cy="145" rx="32" ry="4" fill="#244a581e"/><path d="M72 18h56v96a28 28 0 0 1-56 0Z" fill="#f9ffff" stroke="#5b8291" stroke-width="2"/><g clip-path="url(#vial16${uid})"><rect y="${k==='foam'?88:54}" x="73" width="54" height="90" fill="${fluid}"/>${extra}<rect x="81" y="24" width="6" height="99" rx="3" fill="white" opacity=".4"/><path stroke="#486476" opacity=".65" d="M126 31h-13m13 9h-8m8 9h-13m13 9h-8m8 9h-13"/></g><rect x="66" y="12" width="68" height="9" rx="4" stroke="#5b8291" stroke-width="2" fill="#fff"/>`
  }
  return `<svg role="img" aria-label="${e(r.answer)}" viewBox="0 0 200 160">${art}</svg>`
 }
 function link(id){const r=refs[id];return r?`<a class="v-link" href="${e(r[1])}" target="_blank" rel="noopener noreferrer">${e(r[0])} ↗</a>`:''}
 function cross(r,target){
  if(!r.links?.length)return '';
  const deck=chapters.find(q=>q.id===target).deck;
  return `<div class="v-cross"><span class="v-label">${target==='idtests'?'Related tests':'Crude drug profiles'}</span>${r.links.map(n=>`<button data-go="chapter/${target}/~${n}">${e(deck[n-1].name)} ↗</button>`).join('')}</div>`
 }
 function field(s,v,cl=''){return `<div class="v-field ${cl}"><span class="v-label">${s}</span><div>${v}</div></div>`}
 function details(c,r,print=false){
  const test=c.id==='idtests',tox=c.id==='toxicology';
  const note=r.note?`<div class="v-note"><b>${tox?([5,16].includes(r.n)?'Chart correction':'How it works'):test?'Recognition tip':'Study note'}</b> ${e(r.note)}</div>`:'';
  let main=tox?`<div class="v-pair"><span class="v-plus">${ico('aim',26)}</span>${field(r.cue,e(r.answer),'v-answer')}</div>`:test?`<div class="v-sample"><div class="v-specimen">${specimen(r,print?"print":"show")}</div><div>${field('Positive observation',e(r.answer),'v-answer')}${field('Reagent cue',e(r.chem))}</div></div>${field('Examples in this drug class',e(r.alt))}`:`<div class="v-bio">${field('Scientific name or source',`<span class="${[48,68].includes(r.n)?'':'v-latin'}">${e(r.answer)}</span>`,'v-answer')}${field('Family',e(r.group)+(r.alt?`<small>Also called ${e(r.alt)}</small>`:''),'v-answer')}</div><div class="v-twin">${field('Main constituents',e(r.comp))}${field('Reported uses · study only',e(r.use))}</div>`;
  return main+note+(print?'':cross(r,test?'biosources':'idtests')+link(r.ref))
 }
 function cue(c,r){return c.id==='toxicology'?r.alt:c.id==='idtests'?r.cue:r.part}
 function heading(c,r){
  return `<div class="v-tag">${e(c.id==='biosources'?'Biological source':r.group)}</div><h2>${e(r.name)}</h2><div class="v-sub">${e(cue(c,r))}</div>`
 }
 function start(c,query){
  const root=$('reader'),paper=$('paper'),left=root.querySelector('.left'),main=root.querySelector('.mainread'),right=root.querySelector('.right'),hero=main.querySelector('.chapterhero'),tools=main.querySelector('.readtools'),quiz=$('chapterQuiz');
  const tox=c.id==='toxicology',test=c.id==='idtests',bio=c.id==='biosources';
  root.classList.add('rev16');
  hero.innerHTML=`<div><div class="eyebrow">${e(U[c.unit].title)} &nbsp; / &nbsp; ${e(c.tagline)}</div><h1>${e(c.title)}</h1><p>${e(c.description)}</p></div>${emblem(c.id)}`;
  $('topPractice')?.remove();$('findText').parentNode.remove();main.querySelector('.notice')?.remove();
  const notice=document.createElement('div');notice.className='v-safety';notice.innerHTML=`<span aria-hidden="true">i</span> ${e(c.caution)}`;hero.after(notice);
  const aux=document.createElement('details');aux.className='v-aux';aux.innerHTML=`<summary>${ico('book',16)} Chapter notes &amp; reading tools</summary>`;
  right.className='v-notes';aux.append(tools,right);main.querySelector('.readfooter').before(aux);
  const refsBox=document.createElement('details');refsBox.className='v-aux';refsBox.innerHTML=`<summary>Sources &amp; study notes</summary><div class="v-sources">${tox?'Based on the supplied poisoning chart. The cyanide and fluoride entries are corrected. Some cards describe preventive or supportive care.':test?'Based on the supplied identification chart. The illustrations represent positive observations. Reagent names are memory cues. The diagrams are not experimental instructions.':'Based on the supplied crude drug table. Scientific names and family labels include selected corrections, synonyms and traditional classifications. Constituents and historical uses are illustrative.'}<div>${c.refs.map(link).join(' ')}</div></div>`;
  aux.after(refsBox);
  const saved=state.revision16??={};
  const progress=saved[c.id]??={known:[],last:1};
  const direct=/^~\d+$/.test(query);
  let current=direct?Number(query.slice(1)):progress.last,mode=query&&!direct?'list':'study',uncovered=false,only=false,reverse=false,random=false,pool=[],list=[];
  const keys=c.deck.map(r=>norm(record(r)));
  let groups=[...new Set(c.deck.flatMap(r=>r.group.split(' / ')))].sort();
  const groupName=bio?'families':test?'drug classes':'categories';
  const label=tox?'Exposures':test?'Identification tests':'Crude drugs';
  const retained=left.querySelectorAll('.navitem');
  left.innerHTML=`<div class="v-filter"><div class="v-row"><strong>${label}</strong><small id="vCount"></small></div>
  <label class="v-search">${ico('search',17)}<input id="vFind" title="Search names, families, constituents and chapter notes" aria-label="Search this chapter" type="search" placeholder="${tox?'Poison or antidote':test?'Test, colour or reagent':'Name or family'}"></label>
  <select id="vFilter" aria-label="Filter by ${groupName}"><option value="">All ${groupName}</option>${groups.map(x=>`<option>${e(x)}</option>`).join('')}</select>
  <div class="v-row"><label><input type="checkbox" id="vPending"> Still learning</label><button id="vClear">Reset filters</button></div></div>
  <details id="vDirectory"><summary>Choose a card</summary><div id="vItems"></div></details>`;
  const ch=document.createElement('details');ch.className='v-aux v-ch';ch.innerHTML='<summary>Other chapters in '+e(U[c.unit].title)+'</summary>';
  retained.forEach(x=>{if(!x.classList.contains('active'))ch.append(x)});aux.after(ch);
  const mobile=window.matchMedia('(max-width: 800px)');
  $('vDirectory').open=!mobile.matches;
  const nav=document.createElement('div');nav.className='v-nav';
  nav.innerHTML=`<div class="v-tabs" aria-label="Chapter modes">${[['study','book','Study'],['list','stack','Browse all'],['recall','aim','Recall'],['quiz','bolt','Quiz']].map(([key,i,s])=>`<button data-mode="${key}">${ico(i,16)} ${s}</button>`).join('')}</div><div id="vDone" role="status"></div>`;
  paper.before(nav);
  if(mobile.matches)nav.before(left);
  paper.className='paper v-paper';
  const find=$('vFind'),filter=$('vFilter'),items=$('vItems');
  find.value=direct?'':query;
  if(!direct&&query&&!keys.some(k=>k.includes(norm(query)))){find.value='';mode='study'}
  quiz.querySelector('.quiz-disclaimer').textContent='Original revision questions for this chapter. Your score is stored in this browser and does not affect timed papers.';
  quiz.querySelector('.quiz-head p').textContent='Choose an answer to see the explanation. Your first attempt counts. Use the filter to revisit errors.';
  quiz.querySelector('h2').textContent=c.quiz.length+' practice questions';quiz.querySelector('.eyebrow').textContent='Full chapter quiz';
  const back=document.createElement('button');back.className='v-back';back.textContent='↑ Back to study cards';back.onclick=()=>{switchMode('study');bring()};quiz.append(back);
  function bring(){
   if(nav.getBoundingClientRect().top<document.querySelector('header.top').getBoundingClientRect().bottom||nav.getBoundingClientRect().bottom>innerHeight*.57)nav.scrollIntoView({block:'start',behavior:StudioMotion.scrollMode()})
  }
  function known(n){return progress.known.includes(n)}
  function index(){
   const term=norm(find.value);
   list=c.deck.filter((r,i)=>(!only||!known(r.n))&&(!filter.value||r.group.split(' / ').includes(filter.value))&&(!term||keys[i].includes(term)||norm(r.name).includes(term)));
   pool=list.slice();
   if(random)for(let i=pool.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[pool[i],pool[j]]=[pool[j],pool[i]]}
   if(!pool.some(r=>r.n===current))current=pool[0]?.n||0;
   uncovered=false;
  }
  function directory(){
   $('vCount').textContent=list.length+' / '+c.deck.length;
   items.innerHTML=list.map(r=>`<button data-entry="${r.n}" ${r.n===current&&!['list','quiz'].includes(mode)?'aria-current="true"':''}><span>${String(r.n).padStart(2,'0')}</span>${mode==='quiz'?'Review card '+r.n:mode==='recall'&&reverse?'Card '+r.n:e(r.name)}${known(r.n)?ico('tick',15):''}</button>`).join('')||'<p>No matching cards</p>';
   const row=items.querySelector('[aria-current]');
   if(row && row.offsetHeight && (row.offsetTop<items.scrollTop||row.offsetTop+row.offsetHeight>items.scrollTop+items.clientHeight))items.scrollTop=row.offsetTop-items.clientHeight*.4;
   $('vDone').innerHTML=`${ico('tick',14)} ${progress.known.length} / ${c.deck.length} known`
  }
  function switchMode(next){mode=next;uncovered=false;draw()}
  function jump(n){current=n;if(mobile.matches)$('vDirectory').open=false;switchMode(mode==='recall'?'recall':'study');bring()}
  function step(d){
   const idx=pool.findIndex(x=>x.n===current);
   if(!pool.length)return;
   current=pool[(idx+d+pool.length)%pool.length].n;uncovered=false;draw();bring()
  }
  function draw(){
   nav.querySelectorAll('[data-mode]').forEach(el=>el.setAttribute('aria-pressed',String(el.dataset.mode===mode)));
   paper.hidden=mode==='quiz';quiz.hidden=mode!=='quiz';
   directory();
   if(mode==='quiz')return;
   if(!list.length){paper.innerHTML=`<div class="v-empty">${only&&progress.known.length===c.deck.length?'You know every card in this chapter.':'No matches for these filters.'}<br><button data-act="clear">Show all cards</button></div>`;return}
   if(mode==='list'){
    paper.innerHTML=`<div class="v-list"><div class="v-row"><strong>${list.length} ${c.kind}</strong><small>Choose a row to study</small></div>${list.map(r=>`<button class="v-index" data-entry="${r.n}"><span>${e(r.name)}<small>${e(cue(c,r))}</small></span><span>${test?`<i style="background:${r.color}"></i>`:''}${e(r.answer)}${bio?`<small>${e(r.group)}</small>`:''}</span>${ico('arrow',17)}</button>`).join('')}</div>`;
    return
   }
   const i=pool.findIndex(r=>r.n===current),r=pool[i];
   if(!r)return;
   const hidden=mode==='recall'&&!uncovered;
   const directions=mode==='recall'?`<div class="v-way"><span class="v-label">Start with</span><button data-act="forward" aria-pressed="${!reverse}">${tox?'Exposure':test?'Test name':'Common name'}</button><button data-act="reverse" aria-pressed="${reverse}">${tox?'Treatment':test?'Observation':'Scientific name'}</button></div>`:'';
   const prompt=reverse?(tox?'Which exposure is associated with this treatment and role?':test?'Which test produces this result, and which reagent does it use?':'Which crude drug and family match this source?'):(tox?'Which antidote or treatment is associated with this exposure?':test?'What is the positive result, and which reagent gives it?':'Can you name the source organism and its family?');
   const question=reverse&&hidden?`<div class="v-reverse">${test?`<div class="v-specimen">${specimen(r)}</div>`:''}<div><div class="v-tag">${e(test?r.cue:tox?r.cue:r.part)}</div><h2>${e(r.answer)}</h2></div></div>`:heading(c,r);
   if(progress.last!==current){progress.last=current;save()}
   paper.innerHTML=`${directions}<div class="v-cardbar">
    <div class="v-row"><span class="v-label">Card ${i+1} of ${pool.length}</span><button class="v-random" data-act="shuffle" aria-pressed="${random}" ${pool.length<2?'disabled':''}><svg viewBox="0 0 24 24" width="17" height="17" fill="none" stroke="currentColor" stroke-width="1.8" aria-hidden="true"><path d="M3 6h3c5 0 7 12 12 12h3m-4-4 4 4-4 4M3 18h3q2 0 4-3m4-6q2-3 4-3h3m-4-4 4 4-4 4"/></svg> ${random?'Shuffled':'Shuffle'}</button></div>
    <div class="v-track"><span style="width:${(i+1)/pool.length*100}%"></span></div></div>
    <div class="v-stage" aria-live="polite">${question}
    ${hidden?`<div class="v-conceal"><strong>${prompt}</strong><button class="primary" data-act="reveal">Reveal answer ${ico('arrow',16)}</button></div>`:details(c,r)}
    </div>
    <div class="v-controls"><button aria-label="Previous card" data-act="prev" ${pool.length===1?'disabled':''}>${ico('arrow',17)}<span> Previous</span></button>
    <button data-act="known" aria-pressed="${known(r.n)}" ${hidden?'disabled':''}>${ico('tick',16)} ${known(r.n)?'Known':'Mark known'}</button>
    <button class="primary" aria-label="Next card" data-act="next" ${pool.length===1?'disabled':''}>Next ${ico('arrow',17)}</button></div>`;
  }
  function change(){
   index();if(mode==='quiz')mode='list';draw()
  }
  function clear(){only=false;$('vPending').checked=false;find.value='';filter.value='';current=1;random=false;change()}
  find.oninput=change;find.onkeydown=ev=>{if(ev.key==='Enter'&&list.length)jump(list[0].n)};
  filter.onchange=change;
  $('vPending').onchange=ev=>{only=ev.target.checked;change()};
  $('vClear').onclick=clear;
  items.onclick=ev=>{const btn=ev.target.closest('[data-entry]');if(btn)jump(+btn.dataset.entry)};
  nav.onclick=ev=>{const m=ev.target.closest('[data-mode]')?.dataset.mode;if(m){switchMode(m);bring()}};
  paper.onclick=ev=>{
   const btn=ev.target.closest('button');if(!btn)return;
   if(btn.dataset.entry){mode='study';jump(Number(btn.dataset.entry));return}
   const a=btn.dataset.act;
   if(!a)return;
   if(a==='prev'||a==='next')step(a==='prev'?-1:1);
   else if(a==='clear')clear();
   else if(a==='shuffle'){random=!random;index();current=pool[0]?.n;if(random&&pool.length>1&&current===progress.last){pool.push(pool.shift());current=pool[0].n}draw()}
   else if(a==='forward'||a==='reverse'){reverse=a==='reverse';uncovered=false;draw()}
   else if(a==='reveal'){uncovered=true;draw();bring()}
   else if(a==='known'){
    const already=known(current);
    progress.known=already?progress.known.filter(n=>n!==current):[...progress.known,current];save();
    if(only)index();
    else if(!already&&mode==='recall'&&pool.length>1){step(1);return}
    draw()
   }
   const focus=paper.querySelector('[data-act="'+(a==='reveal'?'known':a)+'"]');focus?.focus({preventScroll:true})
  };
  root.addEventListener('keydown',ev=>{
   if(ev.target.closest('input,textarea,select,summary,[contenteditable]')||ev.altKey||ev.ctrlKey||ev.metaKey||!['study','recall'].includes(mode))return;
   if(['ArrowLeft','ArrowRight'].includes(ev.key)&&pool.length>1){ev.preventDefault();step(ev.key==='ArrowLeft'?-1:1)}
  });
  let startX=0,startY=0;
  paper.addEventListener('touchstart',ev=>{startX=ev.touches[0].clientX;startY=ev.touches[0].clientY},{passive:true});
  paper.addEventListener('touchend',ev=>{const dx=ev.changedTouches[0].clientX-startX,dy=ev.changedTouches[0].clientY-startY;
   if(pool.length>1&&['study','recall'].includes(mode)&&Math.abs(dx)>72&&Math.abs(dy)<Math.abs(dx)*.45&&!getSelection().toString())step(dx<0?1:-1)
  },{passive:true});
  $('print').onclick=()=>{
   const sheet=document.createElement('div');sheet.className='v-print';sheet.innerHTML=c.deck.map(r=>`<section>${heading(c,r)}${details(c,r,true)}</section>`).join('');
   main.append(sheet);window.print();setTimeout(()=>sheet.remove(),500)
  };
  const resize=()=>{if(mobile.matches)nav.before(left);else main.before(left);$('vDirectory').open=!mobile.matches};
  mobile.addEventListener('change',resize);
  const leave=()=>{mobile.removeEventListener('change',resize);window.removeEventListener('hashchange',leave)};
  window.addEventListener('hashchange',leave);
  index();draw()
 }
 function diagram(n){
  const r=chapters[1].deck[n-1];
  return r?`<div class="v-specimen v-quizfig">${specimen(r,'quiz')}</div>`:''
 }
 return {start,restore,diagram};
})();
