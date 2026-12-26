/* Study Studio · browser-local study preferences and classroom models */
const PracticeLab=(()=>{
 'use strict';
 const key='gpat-lab-v22',prefs={name:'',date:'',unit:'',saved:[],recent:[],passed:[],lastLab:''};
 try{Object.assign(prefs,JSON.parse(localStorage.getItem(key)||'{}'))}catch{}
 function saveLocal(){try{localStorage.setItem(key,JSON.stringify(prefs))}catch{notify('Browser storage unavailable. Changes last for this session.')}}
 const list=(a,fn)=>a.map(fn).join('');
 const num=n=>n===0?'0':Math.abs(n)>=1e7||Math.abs(n)<.0001?n.toExponential(4):String(+n.toPrecision(6));
 const nice=n=>n===0?'0':Math.abs(n)<.01?num(n):String(+n.toFixed(2));
 const action=(go,t)=>`<button class="st-btn" data-go="${e(go)}">${t}${paidTag(go)} ${ico('arrow',15)}</button>`;
 const refs={
  model:['Hill and Emax models · Pharmacodynamic modeling','https://pmc.ncbi.nlm.nih.gov/articles/PMC3684160/'],
  shift:['Receptor occupancy and competitive antagonism · section 7','https://pmc.ncbi.nlm.nih.gov/articles/PMC4036078/'],
  kinetics:['University of Florida · Pharmacokinetic equations','https://pharmacy.ufl.edu/files/2012/06/pc_pha5127_ans-first_2013.pdf#page=11'],
  chem:['OpenStax · Concentration and dilution','https://assets.openstax.org/oscms-prodcms/media/documents/Chemistry-OP_XdqVZpQ.pdf#page=165'],
  ratio:['University of Washington · Concentration expressions','https://courses.washington.edu/pharm309/calculations/Lesson2.pdf'],
  buffer:['OpenStax · Buffers','https://openstax.org/books/chemistry/pages/14-6-buffers'],
  area:['University of Florida · AUC and kinetics','https://pharmacy.ufl.edu/files/2013/01/2006-5128-hw1-ans.pdf'],
  bio:['NCBI Bookshelf · Drug bioavailability','https://www.ncbi.nlm.nih.gov/books/NBK557852/']
 };
 const source=k=>`<a class="rx-source" href="${refs[k][1]}" target="_blank" rel="noopener noreferrer">${e(refs[k][0])} ↗</a>`;
 const dayNumber=()=>Math.floor((Date.now()+19800000)/86400000);
 function greeting(part,last){
  const distance=Date.parse(prefs.date+'T00:00:00Z')/86400000-dayNumber();
  const target=Number.isFinite(distance)&&distance>=0?(distance?distance+' day'+(distance===1?'':'s')+' to your exam':'Exam day'):'';
  const u=U[prefs.unit],chapter=last&&(!u||last.unit===u.id)&&!lockedView('chapter',last.id)?last:null;
  const jump=chapter?'chapter/'+chapter.id:u?'unit/'+u.id:'unit/syllabus';
  const note=chapter?'Continue with <strong>'+e(chapterLabel(chapter.title))+'</strong>.':u?'Your focus is <strong>'+e(u.title)+'</strong>.':'Pick a subject or start with the GPAT syllabus.';
  return `<div class="rx-top"><div class="eyebrow today"></div><button id="personalise">${ico('edit22',13)} Personalise</button></div>
   <h1 class="${prefs.name.length>10?'rx-long':''}">Good ${prefs.name?part+', <em>'+e(prefs.name)+'.</em>':'<em>'+part+'.</em>'}</h1>
   <p>${target?'<span class="rx-days">'+e(target)+'</span>':''}${note}</p>
   <div class="hero-actions"><button data-go="${e(jump)}">${chapter?'Resume reading':u?'Open subject':'Open syllabus'}${ico('arrow')}</button><button class="secondary" id="quickPractice">${ico('bolt',17)} Quick practice</button></div>`
 }
 function edit(){
  const units=subjectRows.flatMap(x=>x[2]);
  pop('Personalise your homepage',`<form id="rxPrefs">
    <label class="st-field">Name for your greeting<input id="rxName" maxlength="26" autocomplete="given-name" value="${e(prefs.name)}" placeholder="Your first name"></label>
    <label class="st-field">Study focus<select id="rxUnit"><option value="">Continue my last chapter</option>${list(units,id=>`<option value="${id}" ${prefs.unit===id?'selected':''}>${e(U[id].title)}</option>`)}</select></label>
    <label class="st-field">Target exam date <input type="date" id="rxDate" value="${e(prefs.date)}" min="${new Date(86400000*dayNumber()).toISOString().slice(0,10)}"></label>
    <p>All fields are optional. Your preferences stay in this browser. The countdown uses Indian Standard Time.</p>
    <div class="st-title"><button class="st-btn" type="button" id="rxClear">Clear fields</button><button class="st-btn solid" type="submit">Save preferences</button></div></form>`);
  if(!$('rxDate').validity.valid)$('rxDate').value='';
  $('rxClear').onclick=()=>{for(const i of ['rxName','rxUnit','rxDate'])$(i).value=''};
  $('rxPrefs').onsubmit=ev=>{
   ev.preventDefault();prefs.name=$('rxName').value.trim().replace(/\s+/g,' ');prefs.unit=$('rxUnit').value;prefs.date=$('rxDate').value;
   $('reviewBox').close();saveLocal();render()
  }
 }
 function home({n,complete,score,streak,active,wrong,focus,recent,accuracy}){
  const last=expts.find(t=>t.id===prefs.lastLab),c=tools.find(t=>t.id===prefs.recent[0]);
  const block=(icon,name,href,sub,art)=>`<button class="rx-short rx-${icon}" data-go="${href}"><span class="rx-copy"><b>${name}${paidTag(href)}</b><small>${sub}</small></span>${art}<span class="rx-go">${ico('arrow',17)}</span></button>`;
  const curve=`<svg viewBox="0 0 84 60" aria-hidden="true" class="rx-illustration"><path d="M4 2v53h78M4 38h78M4 21h78M23 2v53M43 2v53M63 2v53" stroke="currentColor" opacity=".17" fill="none"/><path d="M5 52C46 52 42 11 80 11" stroke="currentColor" stroke-width="2" stroke-dasharray="3 3" opacity=".55" fill="none"/><path d="M5 50C43 50 18 6 80 6" fill="none" stroke="currentColor" stroke-width="3"/><circle cx="33" cy="26" r="4" stroke="currentColor" stroke-width="2" fill="var(--surface)"/></svg>`;
  const calc=`<svg class="rx-illustration" viewBox="0 0 84 60" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round"><g transform="translate(19 4) rotate(8 21 25)"><rect width="43" height="52" rx="7" fill="currentColor" fill-opacity=".08"/><rect x="6" y="6" width="31" height="12" rx="2" fill="var(--surface)"/><path d="M20 12h2m5 0h4M9 26h4m6 0h4m6 0h4M9 34h4m6 0h4m6 0h4M9 42h4m6 0h4m6 0h4"/></g></svg>`;
  return `<section class="rx-launch" aria-label="Study shortcuts">
    ${block('today','Daily challenge','challenge',(complete?score+' of 10 correct':n?n+' of 10 answered':streak?'10 MCQs':'10 MCQs · Start today')+(streak?' · '+streak+' day streak':''),`<span class="rx-stamp" style="--pct:${10*n}%">${complete?ico('tick',21):ico('bolt',19)}</span>`)}
    ${block('curve','Pharmacology lab','lab'+(last?'/'+last.id:''),last?'Resume '+e(last.name):'4 interactive experiments',curve)}
    ${block('math','Pharmacy calculators','calculators'+(c?'/'+c.id:''),c?'Last used · '+e(c.name):tools.length+' tools with worked steps',calc)}
   </section>
   ${Explore.home()}<div class="rx-summary">
    ${active?`<button data-go="exam/${exam.key}">${ico('clock',16)} ${Date.now()>=exam.deadline?'View result':'Resume'} · ${e(EXAMS[exam.key].title)} ${ico('arrow',14)}</button>`:recent?`<button data-go="history/${recent.when}">${ico('clock',16)} Last score · ${4*recent.right-recent.wrong}/${4*recent.total}</button>`:''}
    ${wrong?`<button data-go="mock/missed">${ico('aim',16)} Retry ${wrong} missed · Focus on ${e(focus)}${paidTag('mock/missed')}</button>`:''}
    <button data-go="history">${ico('chart',16)} ${accuracy!=='—'?accuracy+' accuracy · ':''}Performance history ${ico('arrow',14)}</button>
   </div>`
 }
 const expts=[
  {id:'response',name:'Concentration–response',short:'Response',icon:'chart',title:'Potency and efficacy',ref:'model',topic:'c11',kind:'pd',
   inputs:[['EC₅₀','nM',1,100,1,10],['Maximum effect','%',10,100,5,80],['Hill coefficient','',.5,3,.1,1]],
   presets:[['Full agonist',10,100,1],['Partial agonist',10,50,1],['Higher potency',2,100,1]],
   explanation:'Change EC₅₀ to move the curve horizontally. A lower EC₅₀ means less concentration is needed for half of that curve’s own maximum. Change Emax to move its plateau.',
   formula:'E = Emax × Cⁿ / (EC₅₀ⁿ + Cⁿ)',base:[10,100,1],cursor:10,
   calc:([ec,m,h],x)=>m/(1+(ec/x)**h),
   metrics:([ec,m,h])=>[['EC₅₀',ec+' nM'],['Half-max response',nice(m/2)+'%']],
   quiz:['If Emax falls from 100% to 50% and EC₅₀ stays fixed, what is the new response at EC₅₀?',['25%','50%','100%'],0,'At EC₅₀ the response is half of the new maximum, or 25%.']},
  {id:'antagonism',name:'Competitive antagonism',short:'Antagonism',icon:'groups',title:'The competitive shift',ref:'shift',topic:'c11',kind:'pd',
   inputs:[['Agonist EC₅₀','nM',1,20,1,10],['Antagonist [B]','nM',0,100,1,20],['Antagonist Kᵦ','nM',1,50,1,10]],
   presets:[['Control',10,0,10],['Twofold shift',10,10,10],['Tenfold shift',10,90,10]],
   explanation:'In this simple equilibrium model, a reversible competitive antagonist moves the response curve to the right. The theoretical maximum stays at 100%. The control uses the same agonist without antagonist.',
   formula:'DR = 1 + [B] / Kᵦ    ·    E = 100 × C / (C + EC₅₀ × DR)',base:[10,0,10],cursor:30,
   calc:([ec,b,k],x)=>100*x/(x+ec*(1+b/k)),
   metrics:([ec,b,k])=>[['Dose ratio',nice(1+b/k)+'×'],['Shifted EC₅₀',nice(ec*(1+b/k))+' nM']],
   quiz:['When [B] equals Kᵦ, how does the concentration for half-maximal effect change?',['It halves','It doubles','It stays fixed'],1,'The dose ratio is 1 + 1 = 2. Twice as much agonist is needed for the same effect.']},
  {id:'elimination',name:'First-order elimination',short:'Elimination',icon:'clock',title:'Concentration over time',kind:'pk',ref:'kinetics',topic:'c7',
   inputs:[['Initial concentration','mg/L',1,50,1,20],['Elimination half-life','h',1,16,.5,4]],
   presets:[['Short half-life',20,2],['Long half-life',20,8],['Higher start',40,4]],
   explanation:'Follow a single well-mixed compartment after an instantaneous input. Each half-life removes half the concentration still present. Elimination is first order with no further input.',
   formula:'k = ln(2) / t½    ·    C(t) = C₀ × e⁻ᵏᵗ',base:[20,4],cursor:8,
   calc:([c,h],x)=>c*2**(-x/h),
   metrics:([c,h],x)=>[['Rate constant',num(Math.LN2/h)+' h⁻¹'],['Remaining',nice(100*2**(-x/h))+'%']],
   quiz:['Starting at 20 mg/L with a 4-hour half-life, what is left after 8 hours?',['10 mg/L','2.5 mg/L','5 mg/L'],2,'Two half-lives have passed. The concentration falls from 20 to 10 and then to 5 mg/L.']},
  {id:'absorption',name:'Absorption and peak',short:'Absorption',icon:'molecule',title:'Time to peak concentration',kind:'pk',ref:'kinetics',topic:'c7',
   inputs:[['Absorption rate kₐ','h⁻¹',.1,3,.05,1],['Elimination rate kₑ','h⁻¹',.05,1,.05,.2],['Bioavailability','%',5,100,5,75]],
   presets:[['Slower input',.25,.2,75],['Faster input',2,.2,75],['Equal rates',.2,.2,75]],
   explanation:'A single oral input enters one compartment with first-order absorption and elimination. The nominal amount divided by apparent volume is fixed at 20 mg/L. Bioavailability scales the curve while the two rates set the peak time.',
   formula:'C(t) = 20 F kₐ (e⁻ᵏᵉᵗ − e⁻ᵏᵃᵗ) / (kₐ − kₑ)    ·    F is a fraction. At equal rates, C(t) = 20 F k t e⁻ᵏᵗ.',
   base:[1,.2,100],cursor:2,
   calc:([a,b,f],x)=>20*f/100*a*(Math.abs(a-b)<1e-7?x*Math.exp(-b*x):(Math.exp(-b*x)-Math.exp(-a*x))/(a-b)),
   metrics:([a,b,f])=>{const p=Math.abs(a-b)<1e-7?1/a:Math.log(a/b)/(a-b);return [['Peak time',nice(p)+' h'],['Peak concentration',nice(expts[3].calc([a,b,f],p))+' mg/L']]} ,
   quiz:['With both rate constants fixed, halving bioavailability will…',['Double peak time','Halve peak concentration','Leave the entire curve unchanged'],1,'Bioavailability is a multiplier on concentration. Peak time is unchanged in this model.']}
 ];


 function lab(id){
  const m=expts.find(x=>x.id===id)||expts[0],pd=m.kind==='pd',unit=pd?'%':' mg/L',xUnit=pd?' nM':' h';
  const defaults=()=>m.inputs.map(i=>i[5]);
  let values=defaults(),cursor=m.cursor,ref=null;
  prefs.lastLab=m.id;saveLocal();
  const controls=list(m.inputs,([name,u,min,max,step,val],i)=>`<div class="rx-control"><label for="slider${i}">${name}</label><output id="val${i}" for="slider${i}"></output>
    <input type="range" id="slider${i}" min="${min}" max="${max}" step="${step}" value="${val}"></div>`);
  app.innerHTML=`<main class="container tools rx-lab">${Explore.nav('lab')}
   <header class="st-head"><div><h1>Pharmacology lab</h1><p>Change a parameter, compare the curves and test your prediction.</p></div>
   ${action('calculators','Pharmacy calculators')}</header>
   <div class="v-strip"><nav class="x-toggle v25-sub"><button data-go="explore/physlab">Organ experiments</button><button aria-pressed="true">Curve experiments</button></nav><button class="st-btn soft" data-go="explore/journey">Drug journey ↗</button></div><nav class="rx-modes" aria-label="Lab experiments">${list(expts,(t,i)=>`<button data-go="lab/${t.id}" aria-pressed="${t===m}"><span>0${i+1}</span>${t.short} ${prefs.passed.includes(t.id)?ico('tick',14):''}</button>`)}</nav>
   <div class="rx-work">
   <section class="st-panel rx-figure">
    <div class="st-title"><h2>${m.title}</h2><div class="rx-legend"><b>Live</b><span id="rxLegend">Reference</span></div></div>
    <div class="rx-meters" id="rxMetrics" aria-live="polite"></div>
    <div id="rxPlot" role="img" aria-label="Simulation plot"></div>
    <div class="rx-control rx-axis"><label for="rxX">${pd?'Inspect concentration':'Inspect time'}</label><output id="rxRead" for="rxX"></output>
    <input aria-label="Move the graph marker" type="range" id="rxX" min="${pd?-1:0}" max="${pd?4:24}" step="${pd?.001:.05}"></div>
    <div class="rx-note" id="rxCaption"></div>
   </section>
   <aside class="st-panel rx-params"><div class="st-title"><h2>Parameters</h2><button id="rxReset" class="st-btn plain">Reset</button></div>
    <div class="rx-presets">${list(m.presets,([title],i)=>`<button data-scenario="${i}">${title}</button>`)}</div>
    ${controls}
    <div class="rx-ops"><button class="st-btn soft" id="rxHold">${ico('stack',15)} Freeze reference</button><button class="st-btn solid" id="rxSave">${ico('saved',14)} Save trial</button></div>
    <p>${m.explanation}</p><details class="rx-detail"><summary>Model and reference</summary><p>${m.formula}</p>${source(m.ref)}</details>
   </aside></div>
   <div class="rx-under"><section class="st-panel"><div class="st-title"><span class="st-kicker">${ico('aim',16)} Check your understanding</span><span id="rxPass"></span></div>
    <h3>${m.quiz[0]}</h3><div class="rx-answers">${list(m.quiz[1],(a,i)=>`<button data-try="${i}">${a}</button>`)}</div>
    <p id="rxMsg" role="status"></p><button class="st-btn plain" data-go="chapter/${m.topic}">Read the related chapter ${ico('arrow',14)}</button></section>
   <section class="st-panel"><div class="st-title"><h2>Lab notebook</h2><small id="rxSavedN"></small></div><div id="rxSaved"></div></section></div>
   <p class="rx-tip">Idealised teaching models use hypothetical parameters. The simulations do not predict patient responses.</p>${foot()}</main>`;
  const slider=$('rxX'),plot=$('rxPlot');
  const xVal=z=>pd?10**z:z, xPos=x=>pd?Math.log10(x):x;
  const X0=pd?-1:0,X1=pd?4:24;
  const compare=()=>ref||(m.id==='antagonism'?[values[0],0,values[2]]:m.base);
  function draw(){
   if(!plot.isConnected)return;
   const control=compare(),v=m.calc(values,cursor),old=m.calc(control,cursor);
   $('rxLegend').textContent=ref?'Frozen':'Reference';
   $('rxHold').innerHTML=ico('stack',15)+(ref?' Clear reference':' Freeze reference');
   $('rxMetrics').innerHTML=list([[pd?'Response':'Concentration',nice(v)+unit],...m.metrics(values,cursor)],([k,v])=>`<div><small>${k}</small><b>${v}</b></div>`);
   const small=plot.clientWidth<510,W=small?370:680,H=small?267:294,L=small?46:59,R=W-23,Y=29,B=H-45;
   const yMax=pd?100:m.id==='elimination'?Math.ceil(Math.max(values[0],control[0])/5)*5:20;
   const cx=z=>L+(z-X0)/(X1-X0)*(R-L),cy=y=>B-y/yMax*(B-Y);
   const xs=pd?[-1,0,1,2,3,4]:[0,4,8,12,16,20,24];
   const line=vals=>Array.from({length:261},(_,i)=>{const z=X0+(X1-X0)*i/260;return (i?'L':'M')+cx(z).toFixed(2)+' '+cy(m.calc(vals,xVal(z))).toFixed(2)}).join('');
   const mx=cx(xPos(cursor)),my=cy(v),trace=line(values);
   plot.dataset.bounds=[W,L,R].join(',');
   plot.innerHTML=`<svg viewBox="0 0 ${W} ${H}" aria-hidden="true">
    <defs><linearGradient id="rxArea" x1="0" y1="0" x2="0" y2="1"><stop stop-color="currentColor" stop-opacity=".18"/><stop offset="1" stop-color="currentColor" stop-opacity=".01"/></linearGradient></defs>
    <text x="${L}" y="14">${pd?'Response (%)':'Concentration (mg/L)'}</text>
    ${list([0,1,2,3,4,5],i=>`<path class="rx-grid" d="M${L} ${cy(i*yMax/5)}H${R}"/><text text-anchor="end" x="${L-9}" y="${cy(i*yMax/5)+4}">${nice(i*yMax/5)}</text>`)}
    ${list(xs,z=>`<path class="rx-grid" d="M${cx(z)} ${Y}V${B}"/><text x="${cx(z)}" text-anchor="middle" y="${B+18}">${num(xVal(z))}</text>`)}
    <text text-anchor="middle" x="${(L+R)/2}" y="${H-3}">${pd?'Concentration (nM, log scale)':'Time (hours)'}</text>
    <path fill="url(#rxArea)" d="${trace} L${R} ${B}H${L}Z"/>
    <path class="rx-ref" d="${line(control)}" fill="none" stroke-width="2.5" stroke-dasharray="6 5"/>
    <path d="${trace}" stroke="currentColor" fill="none" stroke-width="3" stroke-linecap="round"/>
    <path d="M${mx} ${Y}V${B}M${L} ${my}H${mx}" stroke="currentColor" opacity=".65" stroke-dasharray="3 3"/>
    <circle cx="${mx}" cy="${cy(old)}" r="4" class="rx-ref" fill="var(--surface)" stroke-width="2.5"/>
    <circle cx="${mx}" cy="${my}" r="6" fill="currentColor" stroke="var(--surface)" stroke-width="2.5"/>
   </svg>`;
   slider.value=xPos(cursor);slider.setAttribute('aria-valuetext',nice(cursor)+xUnit);
   $('rxRead').textContent=nice(cursor)+xUnit;
   plot.setAttribute('aria-label',(pd?'Response versus concentration':'Concentration versus time')+' at '+nice(cursor)+xUnit+' is '+nice(v)+unit+', reference '+nice(old)+unit);
   const diff=v-old;
   $('rxCaption').innerHTML=`<b>${ref?'Frozen':'Reference'} · ${nice(old)}${unit}</b> at the marker. ${Math.abs(diff)<.000001?'The two readings match.':'Live value is '+nice(Math.abs(diff))+(pd?' percentage points':unit)+(diff>0?' higher.':' lower.')}<small>${list(m.inputs,([label,u],i)=>e(label)+' '+num(control[i])+e(u?' '+u:'')+(i<m.inputs.length-1?' · ':''))}</small>`;
  }
  function sync(){
   m.inputs.forEach((p,i)=>{$('slider'+i).value=values[i];$('val'+i).textContent=num(values[i])+' '+p[1]});
   app.querySelectorAll('[data-scenario]').forEach(el=>el.setAttribute('aria-pressed',String(m.presets[+el.dataset.scenario].slice(1).every((v,j)=>v===values[j]))));draw()
  }
  m.inputs.forEach((p,i)=>$('slider'+i).oninput=ev=>{values[i]=+ev.target.value;sync()});
  app.querySelectorAll('[data-scenario]').forEach(b=>b.onclick=()=>{values=m.presets[+b.dataset.scenario].slice(1);sync()});
  slider.oninput=()=>{cursor=xVal(+slider.value);draw()};
  function point(ev){
   const [w,l,r]=plot.dataset.bounds.split(',').map(Number),rect=plot.getBoundingClientRect();
   const z=Math.max(0,Math.min(1,((ev.clientX-rect.left)*w/rect.width-l)/(r-l)));
   const step=+slider.step;
   cursor=xVal(+(X0+Math.round(z*(X1-X0)/step)*step).toFixed(5));draw()
  }
  plot.onpointerdown=ev=>{if(ev.button!==0)return;plot.setPointerCapture(ev.pointerId);point(ev)};
  plot.onpointermove=ev=>{if(plot.hasPointerCapture(ev.pointerId))point(ev)};
  $('rxHold').onclick=()=>{ref=ref?null:values.slice();draw()};
  $('rxReset').onclick=()=>{values=defaults();ref=null;cursor=m.cursor;sync()};
  function notebook(){
   const saved=prefs.saved.filter(r=>r.id===m.id);
   $('rxSavedN').textContent=saved.length+' / 12';
   $('rxSaved').innerHTML=saved.length?list(saved,(r,i)=>`<div class="rx-trial"><button data-trial="${i}"><b>${e(nice(r.x)+xUnit)} → ${nice(m.calc(r.values,r.x))}${unit}</b><small>${e(r.values.map((n,i)=>m.inputs[i][0]+' '+num(n)+m.inputs[i][1]).join(' · '))}</small></button><button data-delete="${i}" aria-label="Delete trial ${i+1}">${ico('close',15)}</button></div>`):'<p>Save a reading to compare experiments later. Select a saved trial to restore its curve, reference and marker.</p>';
   app.querySelectorAll('[data-trial]').forEach(b=>b.onclick=()=>{const r=saved[+b.dataset.trial];values=r.values.slice();cursor=r.x;ref=r.ref?.slice();sync();$('rxMetrics').scrollIntoView({block:'center'})});
   app.querySelectorAll('[data-delete]').forEach(b=>b.onclick=()=>{prefs.saved=prefs.saved.filter(x=>x!==saved[+b.dataset.delete]);saveLocal();notebook()});
  }
  $('rxSave').onclick=()=>{
   const r={id:m.id,values:values.slice(),x:cursor,ref:ref?.slice()||null};
   if(prefs.saved.some(a=>JSON.stringify(a)===JSON.stringify(r)))return notify('This trial is already in the notebook.');
   if(prefs.saved.filter(a=>a.id===m.id).length>=12)return notify('Delete a trial to free a notebook slot.');
   prefs.saved.unshift(r);saveLocal();notebook();notify('Trial saved on this browser.');
  };
  function pass(){if(prefs.passed.includes(m.id))$('rxPass').textContent='✓ Completed'}
  app.querySelectorAll('[data-try]').forEach(b=>b.onclick=async()=>{
   if(!await checkChoice(m,+b.dataset.try)||!b.isConnected)return;
   const ok=+b.dataset.try===m.answer;
   app.querySelectorAll('[data-try]').forEach(a=>a.removeAttribute('data-outcome'));
   b.dataset.outcome=ok?'right':'wrong';$('rxMsg').textContent=ok?'Correct. '+m.explanation:'Try again. Use the controls to check your prediction.';
   if(ok&&!prefs.passed.includes(m.id)){prefs.passed.push(m.id);saveLocal();pass();app.querySelector('.rx-modes [aria-pressed=true]').insertAdjacentHTML('beforeend',ico('tick',14))}
  });
  sync();notebook();pass();
  const observer=new ResizeObserver(()=>draw());observer.observe(plot);
  release=()=>observer.disconnect()
 }
 let release=null;
 function cleanup(){if(release)release();release=null}


 const mass={mg:1,g:1000,'µg':.001,kg:1e6},vol={mL:1,L:1000,'µL':.001},hours={h:1,min:1/60,s:1/3600};
 const strength={'mg/mL':1,'% w/v':10,'g/L':1,'µg/mL':.001},plasma={'mg/L':1,'µg/mL':1,'ng/mL':.001};
 const field=(label,val,unit='',min=1e-12,max=1e12)=>({label,val,unit,min,max});
 const percent=(name,n)=>field(name,n,'% w/w',0,100);
 const choice=(label,opt)=>({label,opt});
 const out=(label,value,unit,formula,steps,note='')=>({label,value,unit,formula,steps,note});
 function requireValue(ok,why){if(!ok)throw Error(why)}
 const tools=[
  {id:'dilution',name:'Dilution',cat:0,ref:'chem',intro:'Find the stock volume required for a target concentration and final volume.',
   fields:[field('Stock concentration',50,strength),field('Target concentration',10,strength),field('Final volume',250,vol)],
   solve:([s,t,v])=>{
    requireValue(s>=t,'Target concentration cannot exceed stock concentration for a dilution.');
    const x=t*v/s;
    return out('Stock volume',x,'mL','C₁V₁ = C₂V₂',[
     'In mg/mL, C₁ = '+num(s)+' and C₂ = '+num(t)+'. Final volume = '+num(v)+' mL.',
     'V₁ = '+num(t)+' × '+num(v)+' ÷ '+num(s)+' = '+num(x)+' mL.',
     'The final volume exceeds the stock volume by '+num(v-x)+' mL.'],'Use final solution volume in this equation. Volume additivity is an approximation.')
   }},
  {id:'strength',name:'Percentage strength',cat:0,ref:'ratio',intro:'Convert solute mass and final volume into percentage weight by volume.',
   fields:[field('Solute mass',900,mass),field('Final volume',100,vol)],
   solve:([m,v])=>out('Weight by volume',m/(10*v),'% w/v','% w/v = 100 × mass (g) / volume (mL)',[
    'Mass = '+num(m/1000)+' g. Volume = '+num(v)+' mL.',
    '100 × '+num(m/1000)+' ÷ '+num(v)+' = '+num(m/(10*v))+'% w/v.',
    'Equivalent concentration = '+num(m/v)+' mg/mL.'])},
  {id:'ratio',name:'Ratio strength',cat:0,ref:'ratio',intro:'Read a 1 in N weight-by-volume ratio as a mass concentration.',
   fields:[field('Ratio denominator N',1000,'mL per gram')],
   solve:([n])=>out('Concentration',1000/n,'mg/mL','1 : N w/v = 1 g in N mL',[
    '1 g = 1,000 mg in '+num(n)+' mL.',
    '1,000 ÷ '+num(n)+' = '+num(1000/n)+' mg/mL.',
    'Percentage strength = 100 ÷ '+num(n)+' = '+num(100/n)+'% w/v.'])},
  {id:'molarity',name:'Molarity',cat:0,ref:'chem',intro:'Use the molar mass of the chemical form given in the question.',
   fields:[field('Solute mass',5844,mass),field('Molar mass',58.44,'g/mol'),field('Final volume',1000,vol)],
   solve:([m,mw,v])=>out('Molar concentration',m/mw/v,'mol/L','M = mass (g) / [molar mass × volume (L)]',[
    'Amount = '+num(m/1000)+' g ÷ '+num(mw)+' g/mol = '+num(m/1000/mw)+' mol.',
    'Volume = '+num(v/1000)+' L.',
    'M = '+num(m/1000/mw)+' ÷ '+num(v/1000)+' = '+num(m/mw/v)+' mol/L.'])},
  {id:'alligation',name:'Alligation',cat:0,ref:'chem',intro:'Mix two strengths of the same solute on a weight-by-weight basis.',
   fields:[percent('Higher strength',20),percent('Lower strength',5),percent('Target strength',10),field('Total mass',300,'g')],
   solve:([a,b,c,w])=>{
    requireValue(a>b,'Higher strength must exceed lower strength.');
    requireValue(c>=b&&c<=a,'Target strength must lie between the two starting strengths.');
    const x=w*(c-b)/(a-b);
    return out('Higher-strength portion',x,'g','mₕ = total × (target − low) / (high − low)',[
     'High to low parts = '+num(c-b)+' : '+num(a-c)+'.',
     'Higher-strength mass = '+num(w)+' × '+num(c-b)+' ÷ '+num(a-b)+' = '+num(x)+' g.',
     'Lower-strength mass = '+num(w-x)+' g. Total solute = '+num(w*c/100)+' g.'],num(w-x)+' g of the lower-strength material.')
   }},
  {id:'units',name:'Unit converter',cat:0,ref:'ratio',intro:'Convert mass, volume and time within the same measurement type.',
   fields:[choice('Measurement',['Mass','Volume','Time']),field('Quantity',1,mass,0)],
   solve:([kind,n])=>{
    const map=[mass,vol,hours][kind],u=Object.keys(map);
    return out('Converted values',n/map[u[1]],u[1],'New value = value × source factor ÷ target factor',u.map(k=>num(n)+' ÷ '+num(map[k])+' = '+num(n/map[k])+' '+k),'Base unit · '+u[0])
   }},
  {id:'buffer',name:'Buffer pH',cat:1,ref:'buffer',intro:'Estimate the pH of a weak acid and its conjugate base.',
   fields:[field('Acid pKₐ',4.76,'',-20,30),field('Conjugate base [A⁻]',.2,'mol/L'),field('Acid [HA]',.1,'mol/L')],
   solve:([p,b,a])=>out('Estimated pH',p+Math.log10(b/a),'','pH = pKₐ + log₁₀([A⁻] / [HA])',[
    'Base-to-acid ratio = '+num(b)+' ÷ '+num(a)+' = '+num(b/a)+'.',
    'pH = '+num(p)+' + '+num(Math.log10(b/a))+' = '+num(p+Math.log10(b/a))+'.'],(b/a>10||b/a<.1?'The ratio is outside the usual 0.1–10 buffer range. ':'')+'Approximation for an ideal buffer. Activities are approximated by concentrations.')},
  {id:'ionisation',name:'Drug ionisation',cat:1,ref:'buffer',intro:'Compare the charged and uncharged fractions of a monoprotic weak acid or base.',
   fields:[choice('Type',['Weak acid','Weak base']),field('pKₐ',7.9,'',-20,30),field('pH',8.9,'',-5,20)],
   solve:([base,p,h])=>{
    const d=base?h-p:p-h,ratio=10**d;
    return out('Ionised fraction',100/(1+ratio),'%',base?'Ionised % = 100 / (1 + 10^(pH − pKₐ))':'Ionised % = 100 / (1 + 10^(pKₐ − pH))',[
     (base?'pH − pKₐ':'pKₐ − pH')+' = '+num(d)+'.',
     'Uncharged-to-charged ratio = 10^('+num(d)+') = '+num(ratio)+'.',
     'Ionised = 100 ÷ (1 + '+num(ratio)+') = '+num(100/(1+ratio))+'%.'],'Unionised fraction · '+num(100*ratio/(1+ratio))+'%.'+(base?' Use the pKₐ of the conjugate acid.':''))
   }},
  {id:'half-life',name:'Half-life and rate',cat:2,ref:'kinetics',intro:'Convert between an elimination rate constant and a first-order half-life.',lab:'elimination',
   fields:[choice('Known value',['Rate constant','Half-life']),field('Rate constant',.2,'h⁻¹')],
   solve:([half,n])=>out(half?'Elimination rate':'Half-life',Math.LN2/n,half?'h⁻¹':'h',half?'k = ln(2) / t½':'t½ = ln(2) / k',[
    'ln(2) ≈ 0.693147.',
    '0.693147 ÷ '+num(n)+' ≈ '+num(Math.LN2/n)+(half?' h⁻¹.':' h.')],'Assumes first-order elimination.')},
  {id:'remaining',name:'Concentration over time',cat:2,ref:'kinetics',lab:'elimination',intro:'Find a later concentration under first-order elimination.',
   fields:[field('Initial concentration',20,plasma),field('Half-life',4,hours),field('Elapsed time',8,hours,0)],
   solve:([a,h,t])=>{
    requireValue(t/h<1000,'This interval is too long for the numeric range of this calculator.');
    return out('Remaining concentration',a*2**(-t/h),'mg/L','C = C₀ × (½)^(t / t½)',[
     'Half-lives elapsed = '+num(t)+' ÷ '+num(h)+' = '+num(t/h)+'.',
     'Remaining concentration = '+num(a)+' × (½)^'+num(t/h)+' = '+num(a*2**(-t/h))+' mg/L.'],'One compartment with no further input.')
   }},
  {id:'volume',name:'Volume of distribution',cat:2,ref:'kinetics',intro:'Relate the amount in the body to the plasma concentration at the same time.',
   fields:[field('Amount in the model',500,mass),field('Plasma concentration',10,plasma)],
   solve:([m,c])=>out('Apparent volume',m/c,'L','Vd = amount / plasma concentration',['Amount = '+num(m)+' mg. Concentration = '+num(c)+' mg/L.',num(m)+' ÷ '+num(c)+' = '+num(m/c)+' L.'],'An apparent volume can exceed physical body volume.')},
  {id:'clearance',name:'Clearance',cat:2,ref:'kinetics',intro:'Calculate clearance from apparent volume and elimination half-life.',lab:'elimination',
   fields:[field('Apparent volume',40,{L:1,mL:.001}),field('Half-life',8,hours)],
   solve:([v,h])=>out('Clearance',Math.LN2*v/h,'L/h','CL = k × Vd = ln(2) × Vd / t½',[
    'k = ln(2) ÷ '+num(h)+' = '+num(Math.LN2/h)+' h⁻¹.',
    'CL = '+num(Math.LN2/h)+' × '+num(v)+' = '+num(Math.LN2*v/h)+' L/h.',
    'Equivalent to '+num(Math.LN2*v/h*1000/60)+' mL/min.'],'One-compartment model with first-order elimination.')},
  {id:'availability',name:'Absolute bioavailability',cat:2,ref:'bio',lab:'absorption',intro:'Compare oral and IV exposure after adjusting for different amounts.',
   fields:[field('Oral AUC',60,'mg·h/L'),field('IV AUC',50,'mg·h/L'),field('Oral amount',200,mass),field('IV amount',100,mass)],
   solve:([a,b,c,d])=>{
    const f=100*a*d/(b*c);
    return out('Estimated bioavailability',f,'%','F (%) = 100 × AUCₒᵣₐₗ × Dᵢᵥ / (AUCᵢᵥ × Dₒᵣₐₗ)',[
     'Exposure ratio = '+num(a)+' ÷ '+num(b)+' = '+num(a/b)+'.',
     'Amount adjustment = '+num(d)+' ÷ '+num(c)+' = '+num(d/c)+'.',
     'F = 100 × '+num(a/b)+' × '+num(d/c)+' = '+num(f)+'%.'],f>100.000001?'Above 100%. Check the units, sampling and model assumptions.':'Use comparable exposure intervals and assume linear kinetics and equal clearance.')
   }},
  {id:'auc',name:'Area under the curve',cat:2,ref:'area',lab:'absorption',intro:'Integrate observed concentrations by the linear trapezoidal rule.',
   fields:[{label:'Time (h), concentration (mg/L)',series:true,val:'0, 0\n1, 4\n3, 8\n5, 4\n8, 0'}],
   solve:([pts])=>{
    const steps=[];let sum=0;
    for(let i=1;i<pts.length;i++){
     const [t,c]=pts[i-1],[u,d]=pts[i];
     requireValue(u>t,'Times must increase strictly. Check row '+(i+1)+'.');
     const area=(u-t)*(c+d)/2;sum+=area;
     steps.push(num(t)+'–'+num(u)+' h · '+num(u-t)+' × ('+num(c)+' + '+num(d)+') ÷ 2 = '+num(area)+' mg·h/L.')
    }
    return out('Observed AUC',sum,'mg·h/L','AUC = Σ (t₂ − t₁) × (C₁ + C₂) / 2',steps,'From '+num(pts[0][0])+' to '+num(pts[pts.length-1][0])+' h. No extrapolation beyond the last measurement.')
   }}
 ];


 const categories=['Formulation & units','Acids & bases','Pharmacokinetics'];
 const drafts=new Map();
 function calculators(id){
  const t=tools.find(c=>c.id===id)||tools[0];
  prefs.recent=[t.id,...prefs.recent.filter(x=>x!==t.id)].slice(0,4);saveLocal();
  let output='';
  app.innerHTML=`<main class="container tools rx-calcs">${Learn.nav('calculators')}
   <header class="st-head"><div><h1>Pharmacy calculators</h1><p>Enter a practice problem or explore an example. See the formula and each calculation step.</p></div>${action('lab','Pharmacology lab')}</header>
   <div class="rx-calcbox">
   <aside class="st-panel rx-menu">
    <label class="st-field"><span class="only-sr">Filter calculators</span><input id="rxFilter" type="search" placeholder="Find a calculator"></label>
    <div id="rxList"></div></aside>
   <div class="rx-calcmain">
    <label class="st-field rx-select">Choose a calculator<select id="toolSelect">${list(categories,(name,i)=>`<optgroup label="${e(name)}">${list(tools.filter(o=>o.cat===i),o=>`<option value="${o.id}" ${o===t?'selected':''}>${o.name}</option>`)}</optgroup>`)}</select></label>
    <section class="st-panel rx-tool"><div class="st-title"><span class="st-kicker">${ico('calc',16)} ${e(categories[t.cat])}</span><div class="st-actions"><button id="rxExample" class="st-btn plain">Load example</button><button id="clearCalc" class="st-btn">Clear</button></div></div>
    <h2>${e(t.name)}</h2><p>${e(t.intro)}</p>
    <div id="rxEntries" class="rx-fields"></div>
    <div class="rx-answer" id="rxResult" aria-live="polite"></div>
    <div id="rxWork"></div>
    <div class="st-title">${source(t.ref)}${t.lab?action('lab/'+t.lab,'Explore in lab'):''}</div>
    </section>
    <p class="rx-tip">For GPAT practice only. These tools use simplified assumptions and are unsuitable for patient dosing or medicine preparation. Results are rounded for display.</p>
   </div></div>${foot()}</main>`;
  function menu(){
   const q=$('rxFilter').value.trim().toLowerCase();
   $('rxList').innerHTML=list(categories,(name,i)=>{
    const group=tools.filter(a=>a.cat===i&&[name,a.name,a.intro].join(' ').toLowerCase().includes(q));
    return group.length?`<div class="rx-group"><h3>${e(name)}</h3>${list(group,o=>`<button data-go="calculators/${o.id}" aria-pressed="${o===t}">${e(o.name)}${o===t?ico('arrow',14):''}</button>`)}</div>`:''
   })||'<p>No matching calculator.</p>'
  }
  $('rxFilter').oninput=menu;menu();
  $('toolSelect').onchange=ev=>go('calculators/'+ev.target.value);
  let fields=[];
  function paint(draft){
   fields=t.fields.map(i=>({...i}));
   const mode=Number(draft?.values[0]||0);
   if(t.id==='half-life'&&mode===1)fields[1]=field('Half-life',4,'h');
   if(t.id==='units')fields[1]=field('Quantity',1,[mass,vol,hours][mode],0);
   $('rxEntries').innerHTML=list(fields,(p,i)=>{
    const inputid='rxField'+i;
    const v=draft?.values[i]??p.val;
    const opts=o=>list(o,(a,j)=>`<option value="${j}" ${Number(v)===j?'selected':''}>${e(a)}</option>`);
    const pick=typeof p.unit==='object';
    const unit=pick?`<select id="rxUnit${i}" aria-label="${e(p.label)} unit">${list(Object.keys(p.unit),u=>`<option ${draft?.units[i]===u?'selected':''}>${e(u)}</option>`)}</select>`:p.unit?`<span>${e(p.unit)}</span>`:'';
    const el=p.opt?`<select id="${inputid}">${opts(p.opt)}</select>`:p.series?`<textarea rows="6" maxlength="2500" id="${inputid}" placeholder="0, 0&#10;1, 4">${e(v)}</textarea><small>One time and concentration pair per line, separated by a comma. Enter 2 to 50 points.</small>`:`<div class="rx-number"><input id="${inputid}" type="number" inputmode="decimal" step="any" min="${p.min}" max="${p.max}" value="${e(v)}">${unit}</div>`;
    return `<div class="st-field ${p.series?'rx-series':''}"><label for="${inputid}">${e(p.label)}</label>${el}</div>`;
   });
   $('rxEntries').querySelectorAll('input,textarea,select').forEach(el=>{
    if(el.tagName==='SELECT')el.onchange=()=>{
     if(el.id==='rxField0'&&['half-life','units'].includes(t.id)){
      paint({values:[+el.value],units:[]});$('rxField0').focus();return
     }
     run()
    };
    else el.oninput=run;
   });
   run()
  }
  function run(){
   const values=fields.map((p,i)=>$('rxField'+i).value),units=fields.map((p,i)=>$('rxUnit'+i)?.value||p.unit||'');
   drafts.set(t.id,{values,units});
   const panel=$('rxResult'),work=$('rxWork');work.replaceChildren();panel.classList.remove('rx-error');output='';
   try{
    const inputs=fields.map((p,i)=>{
     const raw=values[i].trim();
     requireValue(raw!=='','Enter '+p.label.toLowerCase()+' to see the result.');
     if(p.series){
      const data=raw.split(/\n/).filter(s=>s.trim());
      requireValue(data.length>=2&&data.length<=50,'Use 2 to 50 time points.');
      return data.map((line,j)=>{
       const cells=line.split(',').map(v=>v.trim());
       requireValue(cells.length===2&&cells.every(v=>/^(?:\d+\.?\d*|\.\d+)(?:e[+-]?\d+)?$/i.test(v)&&Number.isFinite(+v)&&+v<=1e12),'Row '+(j+1)+' needs two non-negative numbers separated by a comma.');
       return cells.map(Number)
      })
     }
     const n=Number(raw);
     if(p.opt)return n;
     requireValue(Number.isFinite(n)&&n>=p.min&&n<=p.max,p.label+' must be '+(p.min>0?'positive and no greater than '+num(p.max):'between '+p.min+' and '+num(p.max))+'.');
     return n*(typeof p.unit==='object'?p.unit[units[i]]:1)
    });
    const ans=t.solve(inputs);requireValue(Number.isFinite(ans.value),'Check the units and input range.');
    const result=num(ans.value)+(ans.unit?' '+ans.unit:'');
    panel.innerHTML=`<div><small>${e(ans.label)}</small><strong>${e(result)}</strong>${ans.note?`<span>${e(ans.note)}</span>`:''}</div><button id="rxCopy">${ico('stack',14)} Copy steps</button>`;
    work.innerHTML=`<h3>How it works</h3><div class="rx-equation">${e(ans.formula)}</div><ol>${list(ans.steps,v=>`<li>${e(v)}</li>`)}</ol>`;
    output=[t.name,ans.label+' · '+result,ans.formula,...ans.steps,ans.note,'GPAT Study Studio · Practice only'].filter(Boolean).join('\n');
    $('rxCopy').onclick=async()=>{
     const text=output;
     try{await navigator.clipboard.writeText(text);notify('Working copied.')}
     catch{pop('Copy working','<textarea id="rxManual" aria-label="Calculation working" rows="10" readonly>'+e(text)+'</textarea>');$('rxManual').select()}
    }
   }catch(err){
    panel.classList.add('rx-error');panel.textContent=err.message
   }
  }
  $('rxExample').onclick=()=>paint();
  $('clearCalc').onclick=()=>{fields.forEach((p,i)=>{if(!p.opt)$('rxField'+i).value=''});run();$('rxEntries').querySelector('input,textarea')?.focus()};
  paint(drafts.get(t.id))
 }
 function index(add){
  for(const m of expts)add(9,m.name+' · Pharmacology lab',m.title+' · '+m.explanation,'lab/'+m.id,m.formula);
  for(const t of tools)add(9,t.name+' · Calculator',t.intro,'calculators/'+t.id,categories[t.cat]+' pharmacy calculators')
 }
 return {focus:()=>prefs.unit,index,greeting,edit,home,lab,calculators,cleanup};
})();

