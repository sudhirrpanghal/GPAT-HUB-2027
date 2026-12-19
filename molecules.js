/* Interactive heavy-atom models. See Compound library for geometry and source details. */
const MoleculeLab = (() => {
  'use strict';
  const names = {C:'Carbon',N:'Nitrogen',O:'Oxygen',S:'Sulfur',P:'Phosphorus',Cl:'Chlorine',Br:'Bromine',I:'Iodine',F:'Fluorine',Pt:'Platinum',Fe:'Iron',Na:'Sodium'};
  const colours = {
    C:['#ecfffe','#84e1d9','#2b9c9f','#0d5464','#52afa9'],
    O:['#fff4ec','#ffac98','#ee6955','#8c2d38','#ed9572'],
    N:['#eff6ff','#95c7ff','#4e8ae5','#25428b','#74aff4']
  };
  Object.assign(colours,{
    S:['#fffdeb','#fff399','#edc138','#9b640c','#efcf60'],
    P:['#fff7dd','#ffc980','#ff8e2a','#af4217','#ff9950'],
    F:['#fff','#e2ffcb','#99e595','#358d74','#90e0cb'],
    Cl:['#e6ffea','#a0ef75','#43b84c','#176238','#59cd6f'],
    I:['#f6e6ff','#d1abff','#a677e2','#593192','#be90d8'],
    Br:['#fff1e8','#e5a288','#ba4a25','#692611','#e58046'],
    Pt:['#ffffff','#f1f4fa','#b1c0d1','#576682','#ced7de'],
    Fe:['#fff3dd','#ffc895','#c47145','#823a1b','#ffb070'],
    Na:['#fcecfa','#ffc6fe','#e084e2','#8b428c','#eface2']
  });
  const first=['Paracetamol','Aspirin','Dopamine'];
  const heroModels=[...first.map(n=>COMPOUNDS.find(m=>m.name===n)),...COMPOUNDS.filter(m=>!first.includes(m.name))];
  // Recenter the model before rotation so the camera remains stable during a drag.
  for(const m of COMPOUNDS){
    const center=[1,2,3].map(i=>{const v=m.atoms.map(p=>p[i]);return (Math.max(...v)+Math.min(...v))/2});
    m.xyz=m.atoms.map(a=>a.slice(1).map((n,i)=>n-center[i]));
    m.distance=Math.max(16,5.6*Math.max(...m.xyz.map(v=>Math.hypot(...v))));
    m.spin=m.name==='Paracetamol'?Math.PI+.31:0;
  }
  const fix=n=>Number(n.toFixed(2));
  function project(m,yaw,pitch,roll){
    const X=Math.cos(pitch),Y=Math.cos(yaw),Z=Math.cos(roll);
    const x=Math.sin(pitch),y=Math.sin(yaw),z=Math.sin(roll);
    let scale=54;
    let pts=m.xyz.map(([a,b,c],i)=>{
      const u=a*Y+c*y, v=c*Y-a*y, w=b*X-v*x, d=v*X+b*x;
      const zoom=m.distance/(m.distance-d),rx=(u*Z-w*z)*zoom,ry=-(u*z+w*Z)*zoom;

      return {rx,ry,z:d,zoom,el:m.atoms[i][0]};
    });
    const cx=(Math.max(...pts.map(p=>p.rx))+Math.min(...pts.map(p=>p.rx)))*.5;
    const cy=(Math.max(...pts.map(p=>p.ry))+Math.min(...pts.map(p=>p.ry)))*.5;
    for (const p of pts)scale=Math.min(scale,204/(Math.abs(p.rx-cx)+.62*p.zoom),96/(Math.abs(p.ry-cy)+.62*p.zoom));
    for (const p of pts){
      p.x=fix(225+(p.rx-cx)*scale);p.y=fix(111+(p.ry-cy)*scale);
      p.r=fix(scale*(['Cl','Br','I','S','Pt','Fe','P'].includes(p.el)?.53:p.el==='C'?.458:.441)*p.zoom);
    }
    const lines=m.bonds.map(([a,b,n])=>{
      const p=pts[a],q=pts[b],dx=q.x-p.x,dy=q.y-p.y,mag=Math.hypot(dx,dy)||1;
      const size=scale*(p.zoom+q.zoom)*.5, spread=n>1?size*.14:0;
      const sx=-dy*spread/mag,sy=dx*spread/mag;
      const draw=f=>`M${fix(p.x+sx*f)} ${fix(p.y+sy*f)}L${fix(q.x+sx*f)} ${fix(q.y+sy*f)}`;
      return {path:draw(1)+(spread?draw(-1):'')+(n===3?draw(0):''),width:fix(size*(spread?.118:.206)),z:Math.min(p.z,q.z)-.01};
    });
    return {pts,lines};
  }
  const defs=Object.entries(colours).map(([k,cs])=>`<radialGradient id="atom-${k}" cx=".32" cy=".23" r=".80">${cs.map((color,i)=>`<stop offset="${[0,.19,.47,.91,1][i]}" stop-color="${color}"/>`).join('')}</radialGradient>`).join('');
  function parts(m,prefix="") {
    return m.bonds.map(()=>`<g fill="none" stroke-linecap="round" pointer-events="none"><path stroke="#446379"/><path stroke="#bed6dc"/><path stroke="#f9ffff" opacity=".85" /></g>`).join('')+
    m.atoms.map(([key],i)=>`<g data-atom="${i}" class="mol-atom"><circle r="1" fill="url(#${prefix}atom-${key})"/><ellipse fill="white" cx="-.34" cy="-.5" rx=".23" ry=".125" transform="rotate(-17)" opacity=".6"/><path d="M-.58 .6Q.09 1.07 .70 .43" stroke="#fff" stroke-width=".036" fill="none" opacity=".21"/><circle class="mol-halo" r="1.12" fill="none" stroke="#ffe5ae" stroke-width=".065" opacity="0"/></g>`).join('');
  }
  function draw(nodes,g,m,rot) {
    const {pts,lines}=project(m,...rot);
    lines.forEach((l,i)=>{
      const paths=nodes[i].children;
      paths[2].setAttribute('transform',`translate(0 ${fix(-.14*l.width)})`);
      for(let j=0;j<3;j++){
        paths[j].setAttribute('d',l.path);
        paths[j].setAttribute('stroke-width',fix(l.width*[1.32,1,.24][j]));
      }
    });
    pts.forEach((p,i)=>nodes[lines.length+i].setAttribute('transform',`translate(${p.x} ${p.y}) scale(${p.r})`));
    const order=[...lines,...pts].map((obj,i)=>[obj.z,i]).sort((a,b)=>a[0]-b[0]).map(o=>o[1]);
    const key=order.join();
    if(g.dataset.depth!==key){order.forEach(i=>g.append(nodes[i]));g.dataset.depth=key}
  }
  const icon=(path)=>`<svg width="18" height="18" aria-hidden="true" viewBox="0 0 24 24" stroke="currentColor" stroke-width="1.85" stroke-linejoin="round" stroke-linecap="round" fill="none"><path d="${path}"/></svg>`;
  function markup(detail=false){
    return `<div class="lab" id="lab" role="group" aria-label="Interactive molecule viewer">
      ${detail?'':'<button class="dayHome" id="dayHome" aria-label="Open drug of the day"></button>'}
      <div class="lab-hint">${icon('M3 12h18m-4-4 4 4-4 4M7 8l-4 4 4 4')}<span id="molTip">Drag to rotate</span></div>
      <svg class="lab-scene" id="molScene" tabindex="0" viewBox="0 0 450 222" role="img" aria-describedby="molKeys" xmlns="http://www.w3.org/2000/svg">
      <defs>${defs}</defs><g id="molParts"></g></svg>
      <span class="only-sr" id="molKeys">Use the arrow keys to rotate. Press Home to reset. Hydrogens are implicit. Tap an atom to identify the element.</span>
      ${detail?'<div id="flatDrawing" tabindex="0" hidden></div>':''}
      <div class="lab-actions"><button id="prevMol" aria-label="Previous molecule">${icon('M15 5l-7 7 7 7')}</button>
        ${detail?'<span id="molPosition" aria-live="polite"></span>':`<button id="molFind"  title="Explore this compound"><strong id="molName" aria-live="polite">Paracetamol</strong><span id="molFormula">C₈H₉NO₂</span>${icon('M6 18 18 6M7 6h11v11')}</button>`}
        <button id="nextMol" aria-label="Next molecule">${icon('M9 5l7 7-7 7')}</button></div>
      <button id="molReset" title="Reset orientation" aria-label="Reset molecule orientation">${icon('M4 5v5h5M4 10a8 8 0 1 1 2 8')}</button>
    </div>`;
  }
  function mount($,go,still,settings=null){
    let models=settings?.models||heroModels,flat=false,zoom=1,paused=false;
    const halted=()=>still()||flat||paused||!models.length;

    const svg=$('molScene'),g=$('molParts');
    if(!svg||!g)return ()=>{};
    let index=0,model,rot,nodes,drag,frame=0,stamp=0,visible=true,inView=true,phase=0,manual=false,obs,disposed=false;
    function redraw(){draw(nodes,g,model,[rot[0]+Math.sin(phase)*.34,rot[1]+Math.sin(phase*.75)*.12,rot[2]])}
    function animate(now){
      frame=0;
      if(!inView||disposed||!visible||halted()||manual||drag)return;
      if(now-stamp>=(model.atoms.length>120?115:40)){phase+=Math.min(120,now-stamp)*.0005;stamp=now;redraw()}
      frame=requestAnimationFrame(animate);
    }
    function wake(){if(!frame&&!disposed&&inView&&visible&&!halted()&&!manual&&!drag)frame=requestAnimationFrame(animate)}
    function setZoom(v){
      zoom=Math.min(3,Math.max(1,v));
      const w=450/zoom,h=222/zoom;
      svg.setAttribute('viewBox',`${(450-w)/2} ${(222-h)/2} ${w} ${h}`);
      if(settings){
        $('scaleUp').disabled=zoom>=3;$('scaleDown').disabled=zoom<=1;
        if(flat&&$('flatDrawing').firstElementChild){
          const box=$('flatDrawing'),img=box.firstElementChild;
          img.style.width=img.style.height=(zoom*100)+'%';
          box.scrollLeft=(box.scrollWidth-box.clientWidth)/2;box.scrollTop=(box.scrollHeight-box.clientHeight)/2;
        }
      }
    }
    function motionLabel(){
      if(!settings)return;
      const btn=$('playMol');
      btn.hidden=flat||still();
      const playing=!manual&&!paused;
      btn.title=playing?'Pause rotation':'Play rotation';
      btn.setAttribute('aria-label',btn.title);
      btn.innerHTML=icon(playing?'M8 5v14M16 5v14':'M6 4l14 8-14 8Z');
    }
    function setMode(v){
      flat=!!(v&&model.flat);
      if(!settings)return;
      const box=$('flatDrawing');
      $('lab').classList.toggle('is-flat',flat);
      $('view3d').setAttribute('aria-pressed',String(!flat));
      $('view2d').setAttribute('aria-pressed',String(flat));
      $('view2d').disabled=!model.flat;
      $('view2d').title=model.flat?'Structural formula':'Only the 3D model is available for this entry';
      box.hidden=!flat;box.innerHTML=flat?model.flat:'';
      box.setAttribute('aria-label',model.name+' structural formula');
      svg.style.display=flat?'none':'';
      $('molTip').textContent=flat?'Structural formula':'Drag to rotate';
      motionLabel();setZoom(1);wake()
    }
    function reset(){phase=0;manual=false;rot=[0,.035,model.spin];setZoom(1);redraw();$('molTip').textContent=flat?'Structural formula':'Drag to rotate';motionLabel();wake()}
    function choose(n){
      if(!models.length)return;
      drag=null;
      index=(n+models.length)%models.length;model=models[index];
      g.innerHTML=parts(model,settings?.prefix);g.dataset.depth='';nodes=[...g.children];
      if(settings){
        $('molPosition').textContent=`${index+1} of ${models.length}`;
        $('prevMol').disabled=$('nextMol').disabled=models.length===1;
        settings.changed(model,index);
        setMode(settings.use2D);
      }else{
        $('molName').textContent=model.name;$('molFormula').textContent=model.label;
        $('molFind').setAttribute('aria-label','Explore '+model.name+' · '+model.label);
        $('molFind').title=DRUG_NOTES[model.cid]?'View '+model.name+' profile':'Explore compound';
        $('molName').textContent=DRUG_NOTES[model.cid]?.name||model.name;
      }
      svg.setAttribute('aria-label',model.name+' model, '+model.formula+'. Hydrogens omitted.');
      reset();
      if(!halted())g.animate?.([{opacity:.3,transform:'scale(.94)'},{opacity:1,transform:'scale(1)'}],{duration:285,easing:'ease-out'});
    }
    function manualRotate(){
      if(!manual){rot[0]+=Math.sin(phase)*.34;rot[1]+=Math.sin(phase*.75)*.12;phase=0;manual=true;motionLabel()}
    }
    svg.onpointerdown=ev=>{
      if(ev.button!==0||drag)return;
      const target=ev.target.closest('[data-atom]');
      drag={x:ev.clientX,y:ev.clientY,id:ev.pointerId,atom:target?.dataset.atom,moved:false};
      svg.setPointerCapture(ev.pointerId);
    };
    svg.onpointermove=ev=>{
      if(!drag||drag.id!==ev.pointerId)return;
      const dx=ev.clientX-drag.x,dy=ev.clientY-drag.y;
      if(!drag.moved&&Math.abs(dx)+Math.abs(dy)<3)return;
      drag.moved=true;manualRotate();
      rot[0]+=dx*.011;rot[1]+=dy*.011;drag.x=ev.clientX;drag.y=ev.clientY;redraw();
      $('molTip').textContent='Tap an atom';
    };
    function end(ev){
      if(!drag||drag.id!==ev.pointerId)return;
      if(!drag.moved&&drag.atom!=null&&ev.type==='pointerup'){
        const key=model.atoms[Number(drag.atom)][0];
        $('molTip').textContent=names[key]+' · '+key;
      }
      drag=null;wake();
    }
    svg.onlostpointercapture=svg.onpointerup=svg.onpointercancel=end;
    svg.onkeydown=ev=>{
      if(ev.key==='Home'){ev.preventDefault();reset();return}
      const deltas={ArrowUp:[0,-.22],ArrowDown:[0,.22],ArrowLeft:[-.22,0],ArrowRight:[.22,0]};
      if(!Object.hasOwn(deltas,ev.key))return;
      ev.preventDefault();manualRotate();
      const [x,y]=deltas[ev.key];rot[0]+=x;rot[1]+=y;redraw();
    };
    $('prevMol').onclick=()=>choose(index-1);$('nextMol').onclick=()=>choose(index+1);
    $('molReset').onclick=reset;
    if(settings){
      $('scaleUp').onclick=()=>setZoom(zoom+.5);
      $('scaleDown').onclick=()=>setZoom(zoom-.5);
      $('playMol').onclick=()=>{paused=!(paused||manual);manual=false;motionLabel();wake()};
      $('view3d').onclick=()=>setMode(settings.use2D=false);
      $('view2d').onclick=()=>setMode(settings.use2D=true);
    }else $('molFind').onclick=()=>DRUG_NOTES[model.cid]?DailyDrug.open(model.cid):go('compounds/'+model.cid);
    function visibility(){visible=!document.hidden;wake()}
    function changedMotion(){if(!svg.isConnected)return;motionLabel();wake()}
    document.addEventListener('visibilitychange',visibility);
    document.addEventListener('studio-motion',changedMotion);
    if('IntersectionObserver' in window){obs=new IntersectionObserver(([entry])=>{inView=entry.isIntersecting;wake()});obs.observe($('lab'))}
    choose(settings?.initial||0);
    const release=()=>{disposed=true;cancelAnimationFrame(frame);obs?.disconnect();document.removeEventListener('visibilitychange',visibility);document.removeEventListener('studio-motion',changedMotion)};
    release.select=choose;
    release.update=(items,start=0)=>{models=items;choose(start)};
    return release;
  }
  return {markup,mount,names,colours,project};
})();
