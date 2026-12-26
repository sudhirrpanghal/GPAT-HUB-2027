/* Offline medicinal chemistry library. Course matches are separate from question and exam data. */
const CompoundDesk=(()=>{
 'use strict';
 const roman=['','I','II','III','IV','V','VI'];
 const codes={4:'BP402T',5:'BP501T',6:'BP601T'};
 const storage='gpat-compounds-saved-v1';
 const entryCode=([unit])=>`Sem ${roman[Math.trunc(unit/10)]} · ${unit%10?'Unit '+roman[unit%10]:'Practical'}`;
 const flatTones={C:'#172e42',O:'#ce3727',N:'#1b55ad',S:'#957000',Cl:'#208132',F:'#127b76',P:'#bc5609',Br:'#7F4C19',I:'#A01EEF'};
 const clean=s=>String(s).toLowerCase().replace(/[₀-₉]/g,k=>'₀₁₂₃₄₅₆₇₈₉'.indexOf(k)).replace(/β/g,'beta').replace(/α/g,'alpha').replace(/ph/g,'f').replace(/[^a-z0-9]/g,'');
 const ordered=[...COMPOUNDS].sort((a,b)=>a.name.localeCompare(b.name,'en'));
 const saved=()=>{
   try{const ids=JSON.parse(localStorage.getItem(storage)||'[]');return new Set(ids.filter(Number.isInteger))}catch{return new Set()}
 };
 const courseLinks='<a href="https://pci.gov.in/wp-content/uploads/2023/09/Syllabus_B_Pharm.pdf" target="_blank" rel="noopener noreferrer">PCI syllabus</a>';
 function page(){
   app.innerHTML=`<main class="container chem">
    <header class="chem-head">
      <div><div class="eyebrow">B.Pharm &nbsp; / &nbsp; Medicinal Chemistry I–III</div><h1>Compound library</h1></div>
      <div id="courses" role="group" aria-label="Filter by semester">${[0,4,5,6].map(n=>`<button data-sem="${n}" aria-pressed="${n===0}">${n?'Sem '+roman[n]:'All'}<small>${n?ordered.filter(m=>m.tags.some(t=>Math.trunc(t[0]/10)===n)).length:ordered.length}</small></button>`).join('')}</div>
    </header>
    <div class="chem-grid">
     <section id="chemPanel" aria-label="Browse compounds">
      <div class="chem-controls">
       <label class="chem-input">${ico('search',18)}<input id="chemSearch" autocomplete="off" type="search" placeholder="Name, class, formula or target" aria-label="Search compounds by name, formula, class, mechanism or PubChem CID"></label>
       <div class="chem-filters"><select id="chemUnit" aria-label="Filter by unit"></select><select id="chemGroup" aria-label="Filter by drug class"></select></div>
       <div class="chem-checks"><label><input type="checkbox" id="chemStar"> Synthesis topics</label><label><input type="checkbox" id="chemSaved"> Saved</label></div>
      </div>
      <div class="chem-summary"><button id="chemShow" aria-expanded="false" aria-controls="chemList"><span class="showMobile">Browse</span><span id="chemCount" role="status"></span> ${ico('sort',16)}</button><button id="chemClear">Clear filters</button></div>
      <div id="chemList" tabindex="-1" aria-label="Matching compounds"></div>
      ${PAID?'':'<p class="tier-note">'+ordered.length+' of '+FREE.compounds+' compounds are free. Full access opens the rest.</p>'}
     </section>
     <article id="chemDetail" aria-label="Selected compound">
      <div class="chem-title">
       <div><h2 id="chemName" aria-live="polite"></h2><span id="chemForm"></span><span id="chemMass"></span></div>
       <div class="chem-switch" role="group" aria-label="Structure view"><button id="view3d" aria-pressed="true">3D</button><button id="view2d" aria-pressed="false">2D</button></div>
       <button id="chemPin" aria-label="Save compound" aria-pressed="false">${ico('saved',19)}</button>
      </div>
      <div class="chem-stage">
        ${MoleculeLab.markup(true)}
        <div class="chem-zoom"><button id="scaleDown" title="Zoom out" aria-label="Zoom out">−</button><button id="scaleUp" title="Zoom in" aria-label="Zoom in">+</button></div>
        <button id="playMol" title="Pause rotation" aria-label="Pause rotation"></button>
      </div>
      <div class="chem-desc">
        <div id="chemElements"></div>
        <button id="openProfile" hidden></button><section id="chemMoa" aria-label="Compound mechanism"></section>
        <div id="chemTags"></div>
        <p id="chemNote" hidden></p>
        <div class="chem-actions">
          <button id="chemNotes">${ico('book',16)} Search notes</button>
          <a id="chemSource" target="_blank" rel="noopener noreferrer"></a>
          <a id="chemPdb" href="https://www.rcsb.org/structure/1MSO" target="_blank" rel="noopener noreferrer" hidden>PDB 1MSO ↗</a>
        </div>
      </div>
     </article>
     <div id="chemEmpty" hidden><div>${ico('molecule',40)}<h2>No matches</h2><p>Try another spelling or clear the active filters.</p><button id="chemRestart">Show all compounds</button></div></div>
    </div>
    <details class="chem-info"><summary>How to study the models &amp; check sources</summary>
     <p>Read the three steps below a model or hide the explanation and practise recall as you browse. Use the class link to compare related medicines and review important adverse effects. Shared mechanisms describe the pharmacology of a class. The mechanism of an individual agent may vary.</p>
     <p>Supplementary reading includes regulatory labels, PubChem, DrugBank and research articles. Some records describe chemical scaffolds or toxicity. Use these notes for study only.</p>
     <p>Drag a model, or focus it and use the arrow keys. Tap an atom to identify its element. Use the circular arrow to reset the view. Zoom into a 2D drawing and scroll to inspect the bonds. Saved compounds stay in this browser.</p>
     <p>Semester and unit tags follow the ${courseLinks} for BP402T, BP501T and BP601T. Choose Practical in the unit filter for BP406P or BP607P. The synthesis filter selects entries marked with an asterisk in those courses. Some entries appear in two semesters. The 19 β-lactam examples illustrate classes. Concept-only units and variable polymers such as cholestyramine and colestipol have no separate molecular model.</p>
     <p>Formulas correspond to the linked PubChem records. Molar masses are calculated with RDKit for the displayed forms. Some show the parent molecule or active ion of a named salt. Mixtures are labelled where a representative component is used. Hydrogens are implicit in 3D. Use the 2D drawing for bond order, formal charges and specified stereochemistry.</p>
     <p>Most models show one calculated shape generated with <a target="_blank" rel="noopener noreferrer" href="https://www.rdkit.org/docs/RDKit_Book.html">RDKit</a>. A 3D orientation does not specify a unique stereoisomer or a biological conformation. Human insulin, nesiritide and the two schematic metal complexes have 3D views only. Source links require internet access.</p>
    </details>
   </main>`;
 }
 function mount(){
   const panel=$('chemPanel'),list=$('chemList'),search=$('chemSearch'),unit=$('chemUnit'),group=$('chemGroup'),star=$('chemStar'),pins=$('chemSaved'),pin=$('chemPin');
   let sem=0,filtered=[],current,lab,marks=saved();
   const start=Number(route().split('/')[1])||1983;
   const mobile=()=>matchMedia('(max-width:760px)').matches;
   function expand(open){
     panel.classList.toggle('expanded',open);
     $('chemShow').setAttribute('aria-expanded',String(open||!mobile()));
     panel.querySelector('.showMobile').textContent=open?'Hide':'Browse';
     if(open)reveal();
   }
   function reveal(){
     const b=list.querySelector('[aria-current]');
     if(!b||!list.clientHeight)return;
     const t=b.offsetTop;
     if(t<list.scrollTop||t+b.offsetHeight>list.scrollTop+list.clientHeight)list.scrollTop=t-(list.clientHeight-b.offsetHeight)/2
   }
   const inSem=tag=>!sem||Math.trunc(tag[0]/10)===sem;
   const inUnit=tag=>inSem(tag)&&(!unit.value||tag[0]%10===+unit.value);
   function options(select,title,items){
     const old=select.value;
     select.replaceChildren(new Option(title,''));
     for(const [key,label] of items)select.add(new Option(label,key));
     if(items.some(([key])=>String(key)===old))select.value=old
   }
   function units(){
     const vals=[...new Set(ordered.flatMap(m=>m.tags.filter(inSem).map(t=>t[0]%10)))].sort((a,b)=>(a||6)-(b||6));
     options(unit,'All units',vals.map(n=>[n,n?'Unit '+roman[n]:'Practical']));groups()
   }
   function groups(){
     const vals=[...new Set(ordered.flatMap(m=>m.tags.filter(inUnit).map(t=>t[1])))].sort((a,b)=>a.localeCompare(b,'en'));
     options(group,'All drug classes',vals.map(v=>[v,v]))
   }
   function updatePin(){
     const isSaved=marks.has(current.cid);
     pin.setAttribute('aria-pressed',String(isSaved));
     pin.title=isSaved?'Remove from saved compounds':'Save compound';
     pin.setAttribute('aria-label',pin.title);
     list.querySelector('[aria-current]')?.classList.toggle('pinned',isSaved)
   }
   let hidden=false;
   $('chemMoa').onclick=ev=>{
     const button=ev.target.closest('#moaCover');if(!button)return;
     hidden=!hidden;
     $('moaContent').hidden=hidden;
     $('moaPrompt').hidden=!hidden;
     button.setAttribute('aria-expanded',String(!hidden));
     button.textContent=hidden?'Reveal explanation':'Hide explanation';
   };
   function changed(m,i){
     current=m;
     const prev=list.querySelector('[aria-current]');
     if(prev){prev.removeAttribute('aria-current');prev.tabIndex=-1}
     if(list.children[i])list.children[i].tabIndex=0;
     list.children[i]?.setAttribute('aria-current','true');
     reveal();updatePin();
     $('chemName').textContent=m.name;
     $('openProfile').hidden=!DRUG_NOTES[m.cid];
     $('openProfile').innerHTML=ico('book',16)+' Interactive drug profile '+ico('arrow',16);
     $('openProfile').onclick=()=>DailyDrug.open(m.cid);
     $('chemMoa').innerHTML=MechanismNotes.compound(m,hidden);
     $('chemForm').textContent=m.label;
     $('chemMass').textContent=m.mass.toFixed(2)+' g/mol';
     $('chemElements').innerHTML=[...new Set(m.atoms.map(a=>a[0]))].sort((a,b)=>Object.keys(MoleculeLab.names).indexOf(a)-Object.keys(MoleculeLab.names).indexOf(b)).map(k=>`<span title="${MoleculeLab.names[k]}"><i style="--dot:${MoleculeLab.colours[k][2]};--flatDot:${flatTones[k]||MoleculeLab.colours[k][2]}"></i>${k} <small>${MoleculeLab.names[k]}</small></span>`).join('');
     $('chemTags').innerHTML=[...m.tags].sort((a,b)=>Number(inSem(b))-Number(inSem(a))).map(t=>`<div><span>${entryCode(t)}</span> <b>${e(t[1])}</b>${t[2]?'<em>Synthesis</em>':m.example?'<em>Class example</em>':''}</div>`).join('');
     $('chemNote').hidden=!m.note;
     $('chemNote').textContent=m.note||'';
     $('chemNotes').onclick=()=>go('search/'+encodeURIComponent(m.name));
     $('chemSource').href='https://pubchem.ncbi.nlm.nih.gov/compound/'+m.cid;
     $('chemSource').textContent='PubChem CID '+m.cid+' ↗';
     $('chemPdb').hidden=m.name!=='Human insulin';
     try{history.replaceState(history.state,'','#compounds/'+m.cid)}catch{}
   }
   function filter(initial=false){
     const q=clean(search.value);
     const include=t=>inUnit(t)&&(!group.value||group.value===t[1])&&(!star.checked||t[2]);
     const match=m=>!q||[m.name,m.formula,m.label,m.cid,m.alias||'',PHARMA.compoundMoA[m.cid].text,...PHARMA.compoundMoA[m.cid].steps,...m.tags.filter(include).flatMap(t=>[t[1],t[0]%10?codes[Math.trunc(t[0]/10)]:t[0]===40?'BP406P':'BP607P'])].some(x=>clean(x).includes(q));
     filtered=ordered.filter(m=>(!pins.checked||marks.has(m.cid))&&m.tags.some(include)&&match(m));
     if(q){
       const rank=m=>clean(m.name)===q||String(m.cid)===q||clean(m.formula)===q?0:clean(m.name).startsWith(q)?1:2;
       filtered.sort((a,b)=>rank(a)-rank(b))
     }
     $('chemCount').textContent=filtered.length+' compound'+(filtered.length===1?'':'s');
     $('chemClear').disabled=!(search.value||unit.value||group.value||sem||star.checked||pins.checked);
     $('chemDetail').hidden=!filtered.length;
     $('chemEmpty').hidden=!!filtered.length;
     list.innerHTML=filtered.map((m,i)=>`<button tabindex="-1" data-cpd="${i}" class="chem-item${marks.has(m.cid)?' pinned':''}"><span>${e(m.name)}</span><small>${m.label}</small></button>`).join('');
     const idx=Math.max(0,filtered.findIndex(m=>m.cid===(initial?start:current?.cid)));
     if(initial)lab=MoleculeLab.mount($,go,StudioMotion.still,{models:filtered,initial:idx,changed});
     else lab.update(filtered,idx);
     if(!filtered.length)expand(false);
     $('chemShow').disabled=!filtered.length;
   }
   function semester(n){
     sem=n;
     document.querySelectorAll('[data-sem]').forEach(b=>b.setAttribute('aria-pressed',String(+b.dataset.sem===sem)));
     unit.value='';group.value='';units();filter()
   }
   function clear(){
     star.checked=pins.checked=false;search.value='';semester(0);expand(false)
   }
   $('courses').onclick=ev=>{const b=ev.target.closest('[data-sem]');if(b)semester(+b.dataset.sem)};
   search.oninput=()=>{filter();if(mobile())expand(filtered.length>1&&!!search.value)};
   search.onkeydown=ev=>{
     if(ev.key==='Enter'&&filtered.length){lab.select(0);search.blur();expand(false)}
     if(ev.key==='Escape')expand(false)
   };
   unit.onchange=()=>{group.value='';groups();filter()};
   group.onchange=star.onchange=pins.onchange=()=>filter();
   $('chemClear').onclick=$('chemRestart').onclick=clear;
   $('chemShow').onclick=()=>{if(mobile())expand(!panel.classList.contains('expanded'));else reveal()};
   list.onclick=ev=>{
     const b=ev.target.closest('[data-cpd]');if(!b)return;
     lab.select(+b.dataset.cpd);expand(false)
   };
   list.onkeydown=ev=>{
     if(!['ArrowUp','ArrowDown','Home','End'].includes(ev.key))return;
     ev.preventDefault();
     const n=+ev.target.dataset.cpd;
     const i=ev.key==='Home'?0:ev.key==='End'?filtered.length-1:(n+(ev.key==='ArrowDown'?1:-1)+filtered.length)%filtered.length;
     list.children[i]?.focus()
   };
   pin.onclick=()=>{
     if(marks.has(current.cid))marks.delete(current.cid);else marks.add(current.cid);
     try{localStorage.setItem(storage,JSON.stringify([...marks]))}catch{notify('Saved for this session only')}
     updatePin();if(pins.checked)filter()
   };
   units();filter(true);expand(false);
   return lab
 }
 return {page,mount};
})();

