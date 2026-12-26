// Mechanism study panels share the same citations in both views.
const MechanismNotes=(()=>{
 function sources(o){

   const links=o.sources.map(([name,url])=>`<a href="${e(url)}" target="_blank" rel="noopener noreferrer">${e(name)} ↗</a>`).join('');
   return links?`<div class="moa-cites"><b>Reading</b>${links}</div>`:''
 }
 function panel(o){
   return `<section class="moa-study">
     <div class="moa-title"><h3>How it works</h3>
      <div class="moa-switch" role="group" aria-label="Explanation length"><button data-length="brief" aria-pressed="false">In brief</button><button data-length="text" aria-pressed="true">In detail</button></div>
     </div>
     <p id="phExplanation" aria-live="polite">${e(o.text)}</p>${sources(o)}
   </section>`
 }
 function compound(m,hidden){
   const o=PHARMA.compoundMoA[m.cid],group=PHARMA.items[o.classId];
   const title={class:'Mechanism of action',specific:'Mechanism of action',scaffold:'Scaffold and activity',toxic:'Mechanism of toxicity'}[o.kind];
   const hint=o.kind==='scaffold'?'Can this structure alone predict a therapeutic effect?':`How does ${e(m.name)} act? Recall the target and the resulting effect.`;
   const label=o.kind==='class'?'Class mechanism':'Related class';
   return `<div class="moa-title"><h3>${title}</h3><button id="moaCover" aria-controls="moaContent" aria-expanded="${!hidden}">${hidden?'Reveal':'Hide'} explanation</button></div>
   <p id="moaPrompt" ${hidden?'':'hidden'}>${hint}</p>
   <div id="moaContent" ${hidden?'hidden':''}>
    <ol class="moa-rail" aria-label="${title} in three steps">${o.steps.map((s,i)=>`<li><span>0${i+1}</span>${e(s)}</li>`).join('')}</ol>
    <p>${e(o.text)}</p>
    ${group?`<div class="moa-jump"><span>${label}</span><button data-go="classes/${group.group+1}/moa-${group.id}">${e(group.title)}${paidTag('classes/'+(group.group+1))} →</button></div>`:''}
    ${sources(o)}
   </div>`
 }
 return {compound,panel}
})();

/* Study Studio • local pharmacology library */
const PharmDesk=(()=>{
 'use strict';
 const {cats,items,refs}=PHARMA;
 const norm=s=>s.toLowerCase().normalize('NFKD').replace(/α/g,'alpha').replace(/β/g,'beta').replace(/ph/g,'f').replace(/[^a-z0-9]/g,'');
 const plain=s=>s.replace(/\s*\([^)]+\)/g,'').trim();
 const variants={adrenaline:'epinephrine',noradrenaline:'norepinephrine',acetaminophen:'paracetamol',frusemide:'furosemide',lignocaine:'lidocaine',cromolyn:'cromoglicic acid',insulin:'human insulin',rifampin:'rifampicin',sulphanilamide:'sulfanilamide',suxamethonium:'succinylcholine',glycopyrrolate:'glycopyrronium',ciclosporin:'cyclosporine'};
 const mols=new Map(COMPOUNDS.map(m=>[norm(m.name),m.cid]));
 const match=n=>{const a=plain(n).toLowerCase();return mols.get(norm(variants[a]||a))};
 const searchText=items.map(o=>norm([o.title,...o.drugs,o.topic,o.common,o.alert,o.text,o.brief,...o.steps].join(' ')));
 const tones=['#107c79','#ab6723','#2869a6','#864e85','#386d7c','#8059ad','#b84954','#257e96','#b34b5c','#468052','#26736b','#536bb4','#8a5080','#27776c'];
 const intro=['Cholinergic and adrenergic pathways, ganglia and glaucoma','Histamine, migraine, prostaglandins, arthritis and gout','Cough, mucus clearance and asthma','Pituitary, thyroid, diabetes, reproduction and bone','Neuromuscular blockers, muscle relaxants and local anaesthetics','Anaesthesia, seizures, mood, movement and pain','Blood pressure, angina, heart failure and rhythm','Diuretics, antidiuretics and renal transport','Anaemia, haemostasis, thrombosis and cholesterol','Acid control, vomiting, bowel movement and inflammation','Cell walls, protein synthesis, tuberculosis and leprosy','Fungi, hepatitis, HIV, malaria, protozoa and worms','Cytotoxic, targeted and hormone-directed therapies','Immune modifiers, chelators, dermatology and vaccines'];
 // Original vector symbols. These are pathway schematics, not structural formulas.
 const drawings={
  nerve:'M21 17C13 11 9 22 14 28S27 38 32 30 29 17 21 17ZM16 17 10 9M10 9 3 10M10 9 9 3M13 27 5 31 3 40M5 31 2 26M21 34 19 44 12 49M19 44 23 51M31 21 39 13 47 14M39 13 40 6M31 28C40 27 37 40 47 40S53 27 61 34M49 40l5 8 6 1M21 25h2',
  cell:'M30 8C40 6 55 11 56 25S47 50 31 50 6 41 7 28 16 10 30 8ZM32 18a10 10 0 1 0 .1 20A10 10 0 0 0 32 18M14 24l3-4m26 20 4-3M25 44h5m17-24 3 4M18 35l-1-1',
  lung:'M29 4v14L19 28m16-24v14l10 10M25 16Q19 9 11 23T6 48Q9 55 26 46V24M39 16q6-7 14 7t5 25q-3 7-20-2V24M22 25l-6 14m3-10-6 2m29-6 6 14m-3-10 6 2',
  gland:'M32 8v42M27 21C11 1 6 18 12 30S8 44 18 48 28 38 32 38 36 51 46 48 46 42 52 30 53 1 37 21M27 21q5 4 10 0M27 10h10M27 15h10',
  muscle:'M7 41Q12 21 18 12l9-6 9 7-4 7-8-2-3 13Q33 18 43 27C52 18 64 34 53 44 38 58 7 41 7 41ZM21 31l-1 5M43 27l3 5',
  brain:'M32 15C30 4 17 4 16 15Q5 16 9 26 0 33 9 40 8 50 19 47 29 55 32 46ZM32 15C34 4 47 4 48 15Q59 16 55 26 64 33 55 40 56 50 45 47 35 55 32 46M16 15q0 7 7 6m-14 5 6 1m-6 13q0-7 8-6m5 12q-5-8 3-14m23-17q0 7-7 6m14 5-6 1m6 13q0-7-8-6m-5 12q5-8-3-14',
  heart:'M32 49Q4 30 7 17C11 3 25 6 32 16 39 6 53 3 57 17Q60 30 32 49M4 30h15l5-9 7 17 6-14 4 6h18',
  kidney:'M22 9C10 4 1 25 9 37c5 7 16 4 14-5-2-7 8-13 3-20ZM42 9C54 4 63 25 55 37c-5 7-16 4-14-5 2-7-8-13-3-20ZM22 26c8 0 7 13 7 24m13-24c-8 0-7 13-7 24M14 28q-2-6 3-10m33 10q2-6-3-10',
  blood:'M32 5C23 18 15 24 15 34a17 17 0 0 0 34 0C49 24 41 18 32 5ZM22 34q1 9 10 10M41 26l-5-7',
  gut:'M23 5v10q0 13 10 5C52-1 66 34 45 42c-9 4-14-2-20-3Q13 35 14 51H7q-1-22 12-21c5-1-3-6-3-15V5M46 22q6 9-6 14',
  microbe:'M13 28 31 10a13 13 0 0 1 19 19L32 47a13 13 0 0 1-19-19ZM23 31l2-2m9-9h.5m5 10 3-4m-17 12h1M9 33 3 31m16 19-2 5m21-14 4 4M55 21l6 1M43 6l1-4m-23 17-4-4',
  virus:'M31 11a17 17 0 1 0 2 34 17 17 0 1 0-2-34ZM32 10V3m-4 0h8m-4 42v8m-4 0h8M14 28H7m0-4v8m42-4h8m0-4v8M19 16l-7-7m-3 3 6-6m30 10 7-7m3 3-6-6M19 40l-7 7m-3-3 6 6m30-10 7 7m3-3-6 6M30 20l-5 6 11 5-3 6m5-16h1',
  dna:'M17 5C17 30 47 26 47 51M47 5C47 30 17 26 17 51M18 10h28m-25 8h22m-16 6h10m-10 8h10m-16 6h22m-25 8h28',
  shield:'M32 4Q17 13 10 12v13q0 17 22 27 22-10 22-27V12Q47 13 32 4ZM21 27l8 8 14-15',
  on:'M3 31h18m22 0h18M3 38h18m22 0h18M22 49V21q10 14 20 0v28M32 4v6M25 17l7-6 7 6-7 6zM28 43l4 5 4-5',
  off:'M3 31h18m22 0h18M3 38h18m22 0h18M22 49V21q10 14 20 0v28M22 9l10 8 10-8M22 16l10 8 10-8M27 35l10 10m0-10L27 45',
  gate:'M3 25h17m24 0h17M3 36h17m24 0h17M20 16h6v30h-6zm18 0h6v30h-6zM31 8h2m-2 7h2M26 30h12M31 51h2',
  enz:'M18 14A21 21 0 1 0 46 14L32 30ZM25 7h14l-7 11zM23 38q7 7 15 0M9 6l5 5m36 0 5-5',
  rib:'M12 27c-3-9 7-17 18-17s24 6 21 17Q32 22 12 27ZM3 32h58M17 38q16-5 30 0c3 15-33 15-30 0ZM34 10l4-5m4 1 4-3',
  flow:'M4 8q28 13 56 0M4 48q28-13 56 0M9 28h45m-8-7 8 7-8 7M16 22h4m11 11h4',
  drop:'M32 5C26 16 16 24 16 35a16 16 0 0 0 32 0C48 24 38 16 32 5ZM24 33q0 8 8 10',
  rise:'M6 44h51M9 36l13-14 10 9 20-21H40m12 0v12M14 48v2m16-2v2m16-2v2',
  fall:'M6 46h51M9 12l13 14 10-9 20 21H40m12 0V26M14 50v1m16-1v1m16-1v1',
  signal:'M3 28h9l4-11 7 23 8-33 8 42 6-25 5 9 4-5h7',
  bone:'M13 32 34 13q-2-13 10-8 5 3 4 7 12 0 9 10-2 7-11 4L25 45Q25 57 15 52q-4-3-3-7Q0 45 5 35q3-5 8-3',
  eye:'M3 28Q32-9 61 28 32 65 3 28ZM32 16a12 12 0 1 1-.1 24 12 12 0 0 1 .1-24M32 23a5 5 0 1 1-.1 10 5 5 0 0 1 .1-10',
  immune:'M14 4 28 20v10L8 10M50 4 36 20v10l20-20M28 30v22h8V30M14 14l2-2m32 0 2 2',
  liver:'M7 18Q14 5 36 10l21 3Q64 22 39 31L24 44Q7 55 6 39ZM34 11q-3 10 3 21M10 24q6-10 16-9',
  target:'M32 6a22 22 0 1 0 22 22M32 16a12 12 0 1 0 12 12M32 28 53 7m-9 0h9v9'
 };
 const catPic=['nerve','cell','lung','gland','muscle','brain','heart','kidney','blood','gut','microbe','virus','dna','shield'];
 const sym=(type,cls='')=>`<svg class="${cls}" viewBox="0 0 64 56" fill="none" stroke="currentColor" stroke-width="2.65" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="${drawings[type]||drawings.cell}"/></svg>`;
 function imageKey(o,n){
  const t=o.steps[n].toLowerCase();
  if(!n)return o.kind;
  for(const [rx,key] of [[/eye |pupil|aqueous|ocular/,'eye'],[/clot|platelet|fibrin|blood cell|haemo|red cell/,'blood'],[/dna|genes|transcription|replicat/,'dna'],[/ribosom|protein synthesis|translat/,'rib'],[/bronch|airway|cough|mucus|asthma/,'lung'],[/bone|osteoclast/,'bone'],[/cardiac|heart|contraction strength|rhythm|pulse|nodal|av node/,'heart'],[/vessel|flow|resistance|arteri|pressure|veins|vasodil/,'flow'],[/kidney|urin|tubule|diuresis|renal/,'kidney'],[/seizure|brain|anxiety|mood|psychosis|sleep|alert|sedation|neuro|arousal|cognition/,'brain'],[/nerve|nerve|synap|neur|impulse|tremor|pain/,'nerve'],[/muscle|paralysis|spasm/,'muscle'],[/water|fluid|sweat|secretion/,'drop'],[/antibod|immune|sensitisation|antigen|antitoxin/,'immune'],[/bacterial|bacteri|wall/,'microbe'],[/viral|virus/,'virus'],[/colon|stool|bowel|gut |gastric|stomach|ulcer|vomit/,'gut'],[/liver|hepatic/,'liver'],[/decreas|falls|lower|declin|less |reduce|fewer|limit |slow|inhibit|drop|down/,'fall'],[/higher|rises|more |increas|raise|enhance|promote/,'rise']])if(rx.test(t))return key;
  return n===1?'signal':catPic[o.group]
 }
 function page(id){
   const ci=Number(id)-1;
   const pick=cats[ci];
   app.innerHTML=`<main class="container ph" data-ci="${pick?ci:-1}">
     ${pick?`<button class="ph-back" data-go="classes">← All categories</button>`:''}
     <header class="ph-head"><div><div class="eyebrow">Pharmacology ${pick?' / '+String(ci+1).padStart(2,'0'):' / Study library'}</div><h1>${pick?e(pick.title):'Drug classifications'}</h1></div>
      <button class="ph-practice" id="phQuiz">${ico('bolt',17)} Test yourself</button></header>
     <div class="ph-tools"><label>${ico('search',19)}<input type="search" id="phFind" placeholder="${pick?'Search this category':'Drug, class or effect'}" aria-label="Search by drug name, drug class, mechanism or adverse effect"></label>
      <button id="phSaved" aria-pressed="false">${ico('saved',17)} Saved <small id="phSavedCount"></small></button></div>
     <div id="phBody"></div>
     <details class="ph-about"><summary>Study notes and sources</summary>
      <p>Related branches are grouped for revision. An example can occur in several topics. Older agents are included for classification and may be restricted or unavailable.</p>
      <p>These explanations highlight selected effects and exceptions. Risks depend on the individual drug, route and patient. The symbols are teaching aids. The cards are not prescribing advice or a complete safety reference. Check the current product information for clinical decisions.</p>
      <p>Choose In detail for the pharmacology behind a pathway or In brief for quick recall. Each card includes a drug-label lookup. Online references need internet access. Your saved list stays in this browser.</p></details>
     <dialog id="phDialog" aria-labelledby="phTitle"></dialog></main>`
 }
 const previews=gs=>gs.map((g,i)=>`<button data-go="classes/${i+1}" class="ph-card" style="--tone:${tones[i]}">
   <span class="ph-art">${sym(catPic[i])}</span><span class="ph-cardNo">${String(i+1).padStart(2,'0')}</span><span class="ph-cardLink">${ico('arrow',18)}</span>
   <strong>${e(g.title)}${paidTag('classes/'+(i+1))}</strong><span class="ph-brief">${e(intro[i])}</span><span class="ph-stats">${g.topics.length} topics <i>·</i> ${g.count||g.ids.length} study cards</span></button>`).join('');
 const key='gpat_v15_pharm_pins';
 function saved(){try{return new Set(JSON.parse(localStorage.getItem(key)||'[]').filter(id=>items[id]))}catch{return new Set()}}
 function pickDrugs(o){
   return o.drugs.map(n=>{const id=match(n);return id?`<button class="ph-mol" data-molecule="${id}" title="Explore ${e(n)} in 3D">${e(n)} ↗</button>`:`<span>${e(n)}</span>`}).join(' ')
 }
 const shuffle=arr=>{let a=arr.slice();for(let i=a.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[a[i],a[j]]=[a[j],a[i]]}return a};
 function mount(){
   const ci=Number(document.querySelector('.ph').dataset.ci),category=cats[ci],base=category?.ids||items.filter(o=>!o.locked).map(o=>o.id);
   const search=$('phFind'),out=$('phBody'),savedBtn=$('phSaved'),dlg=$('phDialog'),pins=saved(),test=$('phQuiz');
   let only=false,topic=-1,visible=[],seq=[],selected=-1,at=0,timeout=0,practice=false,quizSet=[],pos=0,score=0,opener=null;
   function count(){
     $('phSavedCount').textContent=base.filter(i=>pins.has(i)).length;
     savedBtn.setAttribute('aria-pressed',String(only));
   }
   function row(i){
     const o=items[i];
     return `<button class="ph-row" data-card="${i}" style="--tone:${tones[o.group]}">
       <span><b>${e(o.title)}${pins.has(i)?ico('saved',14):''}</b><span class="ph-names">${e(o.drugs.join(' · '))}</span></span><span class="ph-go">MOA ${ico('arrow',16)}</span></button>`
   }
   function list(){
     count();
     const alias={ssri:'selective serotonin reuptake inhibitors',ssris:'selective serotonin reuptake inhibitors',snri:'serotonin and noradrenaline reuptake',tca:'tricyclic antidepressants',arb:'angiotensin receptor blockers',arbs:'angiotensin receptor blockers',ppi:'proton pump inhibitors',ppis:'proton pump inhibitors',ccb:'calcium blockers',statin:'statins',beta2agonists:'beta-2 bronchodilators',dmard:'antirheumatic drugs',nsaid:'nsaid',maoi:'mao inhibitors',hrt:'estrogens',cgrp:'cgrp',nrtis:'nucleoside reverse transcriptase inhibitors',tb:'antitubercular drugs'};
     const q=norm(alias[norm(search.value)]||search.value);
     const ook=new Set((q?cats.flatMap(g=>g.topics.filter(t=>norm(t.name).includes(q)).flatMap(t=>t.ids)):[]));
     const ok=i=>(!only||pins.has(i))&&(!q||ook.has(i)||searchText[i].includes(q)||norm(cats[items[i].group].title).includes(q));
     visible=base.filter(ok);
     test.disabled=!visible.length;
     if(!category&&!only&&!q){
       out.innerHTML=`<div class="ph-label"><h2>Browse by category</h2><span>${cats.length} categories · ${items.length} study cards</span></div><div class="ph-grid">${previews(cats)}</div>`;
       return;
     }
     const sections=category&&only?[{name:category.title,ids:base}]:category?category.topics:cats.map(g=>({name:g.title,ids:g.ids.filter(i=>items[i].group===cats.indexOf(g))}));
     const sets=sections.map((t,j)=>({...t,j,ids:t.ids.filter(i=>ok(i)||(!only&&q&&norm(t.name).includes(q)))})).filter(t=>t.ids.length);
     visible=[...new Set(sets.flatMap(t=>t.ids))];
     if(!sets.some(t=>t.j===topic))topic=-1;
     if(!visible.length){
       out.innerHTML=`<div class="ph-empty">${ico(only?'saved':'search',28)}<h2>${only&&!q?'No saved cards here':'No matches'}</h2><p>${only?'Use the bookmark on a class card to save it here.':'Try a shorter drug name or a different spelling.'}</p><button data-reset="1">${category?'Show this category':'Show all categories'}</button></div>`;
       test.disabled=true;return
     }
     const show=sets.filter(t=>topic===-1||topic===t.j);
     visible=[...new Set(show.flatMap(t=>t.ids))];test.disabled=false;
     out.innerHTML=`<div class="ph-label"><h2>${only?'Saved classes':q?'Search results':'Classification'}</h2><span>${visible.length} card${visible.length===1?'':'s'}</span></div>
       <div class="ph-tax"><aside class="ph-aside"><div class="eyebrow">${category?'Topics':'Categories'}</div>
       <select id="phSelect" aria-label="Filter classification"><option value="-1">${category?'All topics':'All categories'}</option>${sets.map(t=>`<option ${topic===t.j?'selected':''} value="${t.j}">${e(t.name)} (${t.ids.length})</option>`).join('')}</select>
       <div class="ph-toc">${[{name:category?'All topics':'All categories',j:-1,ids:[...new Set(sets.flatMap(t=>t.ids))]},...sets].map(t=>`<button data-filter="${t.j}" aria-pressed="${topic===t.j}">${e(t.name)}<small>${t.ids.length}</small></button>`).join('')}</div></aside>
       <div class="ph-branches">${show.map(t=>`<section class="ph-branch"><header><h3>${e(t.name)}</h3><small>${t.ids.length}</small></header>${t.ids.map(row).join('')}</section>`).join('')}</div></div>`;
     $('phSelect').onchange=ev=>{topic=Number(ev.target.value);list()};
   }
   function togglePin(id){
     if(pins.has(id))pins.delete(id);else pins.add(id);
     try{localStorage.setItem(key,JSON.stringify([...pins]))}catch{notify('Saved for this session only')}
     count();
     $('phPin').setAttribute('aria-pressed',String(pins.has(id)));
     $('phPin').title=pins.has(id)?'Remove saved class':'Save class';
     $('phPin').setAttribute('aria-label',$('phPin').title)
   }
   function open(){
     if(!dlg.open){opener=document.activeElement;dlg.showModal();document.body.classList.add('ph-locked')}
     dlg.scrollTop=0;
     $('phClose')?.focus({preventScroll:true})
   }
   function close(){
     clearTimeout(timeout);document.body.classList.remove('ph-locked');
     if(dlg.open)dlg.close()
   }
   dlg.onclose=()=>{
     clearTimeout(timeout);document.body.classList.remove('ph-locked');
     if(!out.isConnected)return;
     if(route().includes('/moa-'))try{history.replaceState(history.state,'','#'+route().split('/moa-')[0])}catch{}
     const target=opener?.dataset?.card;const offset=scrollY;
     list();
     window.scrollTo({top:offset,behavior:'instant'});
     if(target)(out.querySelector(`[data-card="${target}"]`)||search).focus({preventScroll:true});
     else opener?.focus({preventScroll:true})
   };
   const terms={
  'ACE':'Angiotensin-converting enzyme helps form angiotensin II and breaks down bradykinin.',
  'angiotensin II':'A hormone that tightens blood vessels and stimulates aldosterone release.',
  'aldosterone':'A hormone that helps the kidneys retain sodium and excrete potassium.',
  'AT1':'The angiotensin II receptor responsible for many effects that raise blood pressure.',
  'RAAS':'The renin–angiotensin–aldosterone system regulates blood pressure and fluid balance.',
  'alpha-1':'A receptor that usually triggers smooth muscle contraction, including in blood vessels.',
  'alpha-2':'A receptor that can reduce noradrenaline release from nerve endings.',
  'beta-1':'A receptor that increases heart rate and force when stimulated in the heart.',
  'beta-2':'A receptor that relaxes the muscle around the airways when stimulated.',
  'muscarinic':'One family of acetylcholine receptors, found in organs such as the bladder, heart and glands.',
  'nicotinic':'An acetylcholine receptor that opens an ion channel when activated.',
  'D2':'A dopamine receptor involved in movement, reward, nausea and prolactin release.',
  'H1':'A histamine receptor involved in itching, swelling and wakefulness.',
  'H2':'A histamine receptor that stimulates stomach acid production.',
  'M3':'A muscarinic receptor involved in smooth muscle contraction and gland secretion.',
  'cyclic AMP':'A messenger that carries a signal inside cells. The response depends on the tissue.',
  'cyclic GMP':'An internal messenger that helps smooth muscle relax.',
  'GABA':'A major chemical messenger that reduces nerve-cell activity in the brain.',
  'NMDA':'A glutamate receptor that opens an excitatory ion channel.',
  '5-HT':'Another name for serotonin. The numbers and letters following it identify receptor subtypes.',
  'SERT':'The transporter that returns serotonin to a nerve cell.',
  'NET':'The transporter that returns noradrenaline to a nerve cell.',
  'CGRP':'A nerve signalling peptide involved in migraine pain and blood vessel dilation.',
  'COX-1':'An enzyme involved in normal stomach protection and platelet function.',
  'COX-2':'An enzyme that helps form prostaglandins during inflammation and in some normal tissues.',
  'prostaglandins':'Local chemical messengers involved in pain, inflammation and organ function.',
  'TNF':'Tumour necrosis factor, an immune messenger that promotes inflammation.',
  'cytokines':'Signals cells use to coordinate immune responses.',
  'IgE':'An antibody involved in immediate allergic responses.',
  'FSH':'Follicle-stimulating hormone supports follicle development and sperm production.',
  'LH':'Luteinising hormone triggers ovulation and stimulates sex hormone production.',
  'GnRH':'A signal from the hypothalamus that regulates pituitary LH and FSH release.',
  'GH':'Growth hormone, which stimulates tissue growth and metabolism.',
  'IGF-1':'Insulin-like growth factor 1 mediates many growth hormone effects.',
  'PTH':'Parathyroid hormone, a regulator of calcium and phosphate balance.',
  'incretins':'Gut hormones that help the pancreas release insulin after food.',
  'GLP-1':'A gut hormone that promotes insulin release when glucose rises and helps signal fullness.',
  'SGLT2':'A kidney transporter that retrieves glucose and sodium from filtered fluid.',
  'NKCC2':'A kidney transporter that carries sodium, potassium and chloride together.',
  'ENaC':'The epithelial sodium channel allows sodium into cells lining the collecting duct.',
  'AV':'Atrioventricular, referring to the electrical connection between upper and lower heart chambers.',
  'preload':'How much the heart muscle is stretched by filling before contraction.',
  'afterload':'The load a ventricle must overcome to eject blood.',
  'LDL':'A particle carrying cholesterol from the liver to tissues.',
  'fibrin':'The protein mesh that stabilises a blood clot.',
  'thrombin':'An enzyme that converts fibrinogen to fibrin.',
  'plasmin':'An enzyme that breaks down the fibrin mesh of clots.',
  'DHFR':'Dihydrofolate reductase, an enzyme that regenerates active folate.',
  'PABA':'A building block bacteria use to make folate.',
  '30S':'The smaller bacterial ribosome subunit, which reads the genetic message.',
  '50S':'The larger bacterial ribosome subunit, which helps join amino acids.',
  'ergosterol':'A sterol that stabilises fungal cell membranes.',
  'topoisomerase':'An enzyme that manages tension in DNA during copying.',
  'tubulin':'A protein that builds microtubules used in cell division and transport.',
  'VEGF':'A growth signal that stimulates new blood vessel formation.',
  'G6PD':'A red blood cell enzyme that helps defend against oxidative injury.',
  'CNS':'Central nervous system, meaning the brain and spinal cord.',
  'GI':'Gastrointestinal, referring to the stomach and intestines.',
  'bradycardia':'A slower than expected heart rate.',
  'tachycardia':'A faster than expected heart rate.',
  'arrhythmias':'Disturbances of the normal heartbeat.',
  'QT':'Part of the heart’s electrical cycle. Prolongation can increase dangerous rhythm disturbances.',
  'torsades':'A potentially dangerous twisting pattern of ventricular tachycardia.',
  'angioedema':'Sudden deep swelling that can affect the lips, tongue or airway.',
  'oedema':'Swelling caused by fluid accumulating in tissues.',
  'anaphylaxis':'A severe, rapidly developing allergic reaction that can threaten breathing or circulation.',
  'bronchospasm':'Airway muscles tighten and make breathing harder.',
  'syncope':'A brief loss of consciousness from reduced blood flow to the brain.',
  'hypotension':'Blood pressure below the expected range.',
  'postural hypotension':'Blood pressure falls on standing, sometimes causing dizziness or fainting.',
  'ischaemia':'Too little blood reaches a tissue to meet its needs.',
  'hypoglycaemia':'Abnormally low blood glucose.',
  'hypokalaemia':'Low blood potassium.',
  'hyperkalaemia':'High blood potassium.',
  'hyponatraemia':'Low blood sodium.',
  'hypocalcaemia':'Low blood calcium.',
  'hypercalcaemia':'High blood calcium.',
  'hypersensitivity':'An exaggerated immune response to a substance.',
  'neutropenia':'Low levels of a type of white cell important for fighting infection.',
  'agranulocytosis':'A severe shortage of infection-fighting white blood cells.',
  'thrombocytopenia':'A low platelet count, which can increase bleeding risk.',
  'haemolysis':'Red blood cells break down prematurely.',
  'methaemoglobinaemia':'Haemoglobin is altered so it carries oxygen less effectively.',
  'neuropathy':'Nerve damage that can cause tingling, pain, numbness or weakness.',
  'dyskinesia':'Involuntary movements.',
  'dystonia':'Involuntary muscle contractions that can cause abnormal postures.',
  'ataxia':'Poor coordination of balance or movement.',
  'hepatotoxicity':'Damage to liver cells.',
  'nephrotoxicity':'Drug-related kidney injury.',
  'rhabdomyolysis':'Serious skeletal muscle breakdown that can damage the kidneys.',
  'pneumonitis':'Inflammation of lung tissue.',
  'ileus':'Slowing or stopping of the movement of the intestine.',
  'alopecia':'Hair loss.',
  'photosensitivity':'An unusually strong skin reaction to light.'
 };
 const present=(s,k)=>new RegExp('(^|[^a-z0-9])'+k+'(?=$|[^a-z0-9])','i').test(s);
 function gloss(o){
   const full=[o.title,...o.steps,o.text,o.common,o.alert].join(' ');
   const entries=Object.entries(terms).filter(([k])=>present(full,k));
   return entries.length?`<details class="ph-reading ph-terms"><summary>Key terms (${entries.length})</summary><dl>${entries.map(([k,v])=>`<div><dt>${k}</dt><dd>${v}</dd></div>`).join('')}</dl></details>`:''
 }
 function clue(o,n){
   const label=o.steps[n];
   const k=Object.keys(terms).find(k=>present(label,k));
   if(k)return terms[k];
   if(n===0)return ({
     on:'A receptor or signalling pathway is activated.',
     off:'A signal is blocked or its target becomes less responsive.',
     gate:'A channel or transporter changes the movement of substances across a membrane.',
     enz:'An enzyme step is altered, changing how much product is made.',
     dna:'Watch how genetic material or gene activity is affected.',
     cell:'Start with the change in cell or tissue function.',
     shield:'The first step protects a surface or binds a target.',
     flow:'Follow the changes in movement of material or fluid.',
     nerve:'The drug changes how nerve cells send signals.',
     rib:'The ribosome is the cell’s protein-making machinery.'
   })[o.kind];
   if(n===1)return `${o.steps[0]} → ${o.steps[1]}`;
   return `${o.steps[1]} → ${o.steps[2]}`
 }


   function progress(n,autoplay=false){
     clearTimeout(timeout);at=n;
     dlg.querySelectorAll('.ph-node').forEach((b,i)=>{b.classList.toggle('visited',i<=at);b.setAttribute('aria-pressed',String(i===at))});
     const o=items[selected],p=$('phCaption');
     p.innerHTML=`<b>${['Action','Next change','Result'][n]}</b> ${e(clue(o,n))}`;
     if(autoplay&&n<2)timeout=setTimeout(()=>progress(n+1,true),1850);
   }
   const top=(t,nav='')=>`<div class="ph-top"><span>${e(t)}</span>${nav}<button class="ph-close" id="phClose" aria-label="Close" data-action="close">${ico('close',20)}</button></div>`;
   function card(i){
     clearTimeout(timeout);selected=i;const o=items[i],g=cats[o.group];
     const current=seq.indexOf(i),isSaved=pins.has(i);
     const label=isSaved?'Remove saved class':'Save class';
     dlg.innerHTML=top(`${g.title} / ${o.topic}`,`<button id="phPin" data-action="pin" aria-pressed="${isSaved}" aria-label="${label}" title="${label}">${ico('saved',18)}</button>`)+`
     <div class="ph-content">
       <h2 id="phTitle">${e(o.title)}</h2>
       <div class="ph-examples"><b>Examples</b> ${pickDrugs(o)}</div>
       <section class="ph-path"><div class="ph-pathTitle"><span>Mechanism of action</span><button data-action="replay" title="Play the three steps">↻ Replay</button></div>
         <div class="ph-steps">${o.steps.map((s,n)=>`<button class="ph-node" data-step="${n}"><span class="ph-drawing">${sym(imageKey(o,n))}<em>${n+1}</em></span><strong>${e(s)}</strong></button>`).join('')}</div>
         <div id="phCaption"></div>
       </section>
       ${MechanismNotes.panel(o)}
       <div class="ph-effects"><section><h3>Typical effects</h3><p>${e(o.common)}</p></section><section><h3>Important risks &amp; exceptions</h3><p>${e(o.alert)}</p></section></div>
       ${gloss(o)}<details class="ph-reading"><summary>Topic references and safety notes</summary><p>Selected adverse effects for revision. Frequency and risk differ by agent and route. Check the individual label for the full safety profile. The diagram illustrates the pathway in simplified steps.</p>
       <div>${o.read.map(k=>`<a href="${e(refs[k][1])}" target="_blank" rel="noopener noreferrer">${e(refs[k][0])} ↗</a>`).join('')}<a href="https://dailymed.nlm.nih.gov/dailymed/search.cfm?query=${encodeURIComponent(plain(o.drugs[0]))}" target="_blank" rel="noopener noreferrer">Search US labels for ${e(plain(o.drugs[0]))} ↗</a></div></details>
     </div>
     <footer class="ph-footer"><button data-action="jpeg" id="phJpg">↓ Save JPEG</button>${practice?`<button class="ph-btn" data-action="continue">${pos+1===quizSet.length?'See result':'Next question'} →</button>`:`<div><button data-action="prev" aria-label="Previous class" ${seq.length===1?'disabled':''}>←</button><span>${current+1} / ${seq.length}</span><button data-action="next" aria-label="Next class" ${seq.length===1?'disabled':''}>→</button></div>`}</footer>`;
     open();
     if(StudioMotion.still())progress(2);else progress(0,true)
   }
   function quiz(){
     clearTimeout(timeout);
     if(pos>=quizSet.length){
       dlg.innerHTML=top('Quick recall')+`<div class="ph-q"><h2 id="phTitle">${score} of ${quizSet.length} correct</h2><p>${score===quizSet.length?'All mechanisms identified.':'Revisit any unfamiliar mechanisms in the class list.'}</p><button class="ph-btn" data-action="again">Practise again</button></div>`;open();return
     }
     const card=CLASS_QUIZ[quizSet[pos]];
     dlg.innerHTML=top(`Quick recall · ${pos+1} of ${quizSet.length}`)+`<div class="ph-q"><h2 id="phTitle">Which class fits this mechanism?</h2>
       <p>${e(card.q)}</p><div class="ph-answers">${card.options.map((title,k)=>`<button data-answer="${k}"><b>${'ABCD'[k]}</b>${e(title)}</button>`).join('')}</div>
       <div id="phFeedback" role="status"></div></div>`;open()
   }
   function begin(){
     practice=true;seq=visible.slice();quizSet=shuffle(seq).slice(0,5);pos=score=0;quiz()
   }
   test.onclick=begin;
   dlg.onclick=async ev=>{
     if(ev.target===dlg){const b=dlg.getBoundingClientRect();if(ev.clientX<b.left||ev.clientX>b.right||ev.clientY<b.top||ev.clientY>b.bottom)close();return}
     const b=ev.target.closest('button');if(!b||b.disabled)return;
     const d=b.dataset;
     if(d.length){
       $('phExplanation').textContent=items[selected][d.length];
       dlg.querySelectorAll('[data-length]').forEach(el=>el.setAttribute('aria-pressed',String(el===b)));
       return
     }
     if(d.step!==undefined){progress(+d.step);return}
     if(d.molecule){close();go('compounds/'+d.molecule);return}
     if(d.answer!==undefined){
       const card=CLASS_QUIZ[quizSet[pos]];
       if(!await checkChoice(card,+d.answer)||!b.isConnected)return;
       selected=card.classId;
       const correct=+d.answer===card.answer;score+=Number(correct);
       dlg.querySelectorAll('[data-answer]').forEach(el=>{el.disabled=true;el.classList.toggle('right',+el.dataset.answer===card.answer)});
       if(!correct)b.classList.add('incorrect');
       $('phFeedback').innerHTML=`<b>${correct?'Correct.':'Answer · '+e(items[selected].title)}</b><p>${e(items[selected].steps.join(' → '))}</p><div><button data-action="review">Review card</button><button class="ph-btn" data-action="continue">${pos+1===quizSet.length?'See result':'Next question'} →</button></div>`;
       $('phFeedback').scrollIntoView({block:'nearest'});return
     }
     switch(d.action){
       case 'pin':togglePin(selected);break;
       case 'close':close();break;
       case 'prev':case 'next':card(seq[(seq.indexOf(selected)+(d.action==='next'?1:-1)+seq.length)%seq.length]);break;
       case 'replay':progress(0,true);break;
       case 'continue':pos++;quiz();break;
       case 'review':card(selected);break;
       case 'again':begin();break;
       case 'jpeg':
        b.disabled=true;
        try{await jpeg(items[selected]);b.textContent='✓ JPEG ready'}catch{b.textContent='Retry JPEG'}finally{b.disabled=false}
     }
   };
   dlg.onkeydown=ev=>{
     if(practice||seq.length<2||!['ArrowLeft','ArrowRight'].includes(ev.key))return;
     ev.preventDefault();card(seq[(seq.indexOf(selected)+(ev.key==='ArrowRight'?1:-1)+seq.length)%seq.length])
   };
   search.oninput=()=>{topic=-1;list()};
   savedBtn.onclick=()=>{only=!only;topic=-1;list()};
   out.onclick=ev=>{
     const b=ev.target.closest('button');if(!b)return;
     const d=b.dataset;
     if(d.card!==undefined){practice=false;seq=visible.slice();card(+d.card)}
     if(d.reset){search.value='';only=false;topic=-1;list()}
     if(d.filter!==undefined){
       topic=+d.filter;list();
       out.querySelector('[data-filter="'+topic+'"]')?.focus({preventScroll:true});
       out.querySelector('.ph-tax')?.scrollIntoView({block:'start',behavior:'instant'})
     }
   };
   list();
   const requested=route().split('/')[2];
   if(/^moa-[0-9]+$/.test(requested)){
     const id=Number(requested.slice(4));
     if(visible.includes(id)){seq=visible.slice();card(id)}
   }
   return ()=>{clearTimeout(timeout);dlg.onclose=null;close()};
 }

 async function jpeg(o){
   // Draw directly at export resolution to preserve the diagram and lettering.
   await document.fonts.ready;
   const c=document.createElement('canvas');c.width=1600;c.height=3200;
   const ctx=c.getContext('2d');
   const rect=(x,y,w,h,col,r=22)=>{ctx.fillStyle=col;ctx.beginPath();ctx.roundRect(x,y,w,h,r);ctx.fill()};
   const ink='#133248',teal='#066961',gold='#f6d493';
   const type=(s,x,y,sz,color=ink,bold=false,center=false,face='Studio Sans')=>{
     ctx.font=`${bold?'700':'400'} ${sz}px "${face}", sans-serif`;ctx.textAlign=center?'center':'left';ctx.fillStyle=color;
     if(s)ctx.fillText(s,x,y)
   };
   const para=(s,x,y,w,sz,color=ink,bold=false,center=false,face='Studio Sans')=>{
     type('',x,y,sz,color,bold,center,face);
     const lines=[];let line='';
     for(const word of s.split(' ')){let tmp=line?line+' '+word:word;if(line&&ctx.measureText(tmp).width>w){lines.push(line);line=word}else line=tmp}
     lines.push(line);
     for(let l of lines){type(l,x,y,sz,color,bold,center,face);y+=Math.round(sz*1.34)}return y
   };
   rect(0,0,c.width,c.height,'#f7f7f1',0);rect(0,0,1600,112,ink,0);
   type('GPAT   Study Studio',66,72,39,gold,true);type('PHARMACOLOGY    /    DRUG CLASSES',910,70,28,'#b3e6df',true);
   let y=para(o.topic.toUpperCase(),70,185,1460,28,teal,true);
   y=para(o.title,67,y+52,1460,61,ink,false,false,'Studio Serif');
   y=para('Examples   ·   '+o.drugs.join(', '),70,y+4,1450,32,'#455f70')+16;
   rect(62,y,1476,419,ink,34);type('MECHANISM OF ACTION',112,y+59,26,gold,true);
   o.steps.forEach((step,n)=>{
     const cx=324+n*475;
     ctx.save();ctx.translate(cx-76,y+94);ctx.scale(2.375,2.375);ctx.strokeStyle='#89e2ce';ctx.lineWidth=2.5;ctx.lineJoin=ctx.lineCap='round';ctx.stroke(new Path2D(drawings[imageKey(o,n)]));ctx.restore();
     if(n<2)type('→',cx+237,y+182,57,gold,false,true);
     type(['01    ACTION','02    CHANGE','03    RESULT'][n],cx,y+272,24,gold,true,true);
     para(step,cx,y+322,427,31,'#ffffff',true,true);
   });
   y=para(o.text,70,y+491,1450,39,ink)+13;
   const reading=o.sources.map(a=>a[0]).join('   /   ');
   if(reading)y=para(reading,70,y,1450,25,teal)+21;
   for(const [a,b,c1,c2] of [['TYPICAL EFFECTS',o.common,'#dff2eb',teal],['IMPORTANT RISKS & EXCEPTIONS',o.alert,'#f9eadb','#974621']]){
     rect(62,y,1476,205,c1);type(a,103,y+52,27,c2,true);
     const end=para(b,103,y+107,1390,33,ink);y=Math.max(y+224,end+14);
   }
   y=para('Selected effects for revision only. Risks vary by drug and route. Consult current product information.',69,y+39,1450,26,'#48606d');
   y=para('Further reading   ·   '+refs[o.read.find(k=>!k.startsWith('w'))][1],69,y+10,1450,25,teal)+20;
   const canvas=document.createElement('canvas');canvas.width=c.width;canvas.height=y;canvas.getContext('2d').drawImage(c,0,0);
   const blob=await new Promise(resolve=>canvas.toBlob(resolve,'image/jpeg',.95));if(!blob)throw new Error('JPEG');
   const a=document.createElement('a');a.href=URL.createObjectURL(blob);a.download='GPAT-'+o.title.replace(/[^a-z0-9]+/gi,'-')+'.jpg';document.body.appendChild(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(a.href),10000)
 }
 return {page,mount};
})();

