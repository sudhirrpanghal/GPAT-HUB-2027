/* GPAT Study Studio. Original parametric anatomy for orientation and drug-target study.
   Coordinates are in illustrative centimetres from the crown. Anterior is +z. */
function buildBody(stage,organs,onPick,selected,onLand,onMode,spec=null) {
 const T=THREE, tau=Math.PI*2, sin=Math.sin,cos=Math.cos;
 const v=(x,y,z)=>new T.Vector3(x,-y,z);
 const scene=new T.Scene(),root=new T.Group(),camera=new T.OrthographicCamera(-60,60,55,-55,1,600);
 camera.position.z=300;scene.add(root);
 let canvas=stage.querySelector('canvas'),gl,ctx;
 try{if(canvas.getContext('webgl2',{antialias:true,alpha:true})||canvas.getContext('webgl',{antialias:true,alpha:true})){
   gl=new T.WebGLRenderer({canvas,antialias:true,alpha:true});gl.setClearColor(0,0)
 }}catch{}
 if(!gl){const c=canvas.cloneNode();canvas.replaceWith(c);canvas=c;ctx=c.getContext('2d')}
 const parts=[],materials={},vec=new T.Vector3(),shine=new T.DirectionalLight('#fff1dd',2.15),edge=new T.DirectionalLight('#7afaff',2.4);
 shine.position.set(-4,9,7);edge.position.set(6,4,-5);
 scene.add(new T.HemisphereLight(0xc9f0ff,0x775566,1.65),shine,edge);
 let owner='skin';
 const glass=new T.ShaderMaterial({transparent:true,depthWrite:false,side:T.FrontSide,
  vertexShader:'varying vec3 n;varying vec3 p;void main(){n=normalize(normalMatrix*normal);p=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
  fragmentShader:'varying vec3 n;varying vec3 p;void main(){vec3 a=normalize(n);float f=pow(1.-abs(a.z),2.2);float d=max(0.,dot(a,normalize(vec3(-.4,.75,.45))));float lines=smoothstep(.975,1.,cos(p.y*5.));gl_FragColor=vec4(mix(vec3(.12,.48,.64),vec3(.65,1.,.98),f*.85+d*.22),.055+d*.13+f*.64+lines*.02);}'});
 function add(geometry,col,opacity=1){
  const key=owner+col+opacity;
  const mat=owner==='skin'?glass:(materials[key]??=new T.MeshPhongMaterial({color:col,side:T.DoubleSide,shininess:29,specular:0x313137,transparent:opacity<1,depthWrite:opacity===1,opacity}));
  if(owner.startsWith('focus-')&&gl&&!mat.userData.tissue){
   mat.userData.tissue=true;
   mat.specular.setHex(0x555051);mat.shininess=41;
   mat.onBeforeCompile=shader=>{
    shader.vertexShader='varying vec3 organicPos;\n'+shader.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\n organicPos = position*vec3(length(modelMatrix[0].xyz),length(modelMatrix[1].xyz),length(modelMatrix[2].xyz));');
    shader.fragmentShader=`varying vec3 organicPos;
     float randomTissue(vec3 p){p=fract(p*.1031);p+=dot(p,p.zyx+31.32);return fract((p.x+p.y)*p.z);}
     float organicNoise(vec3 p){
      vec3 a=floor(p),f=fract(p);f=f*f*(3.-2.*f);
      vec3 u=vec3(1,0,0),v=vec3(0,1,0),w=vec3(0,0,1);
      return mix(mix(mix(randomTissue(a),randomTissue(a+u),f.x),mix(randomTissue(a+v),randomTissue(a+u+v),f.x),f.y),
       mix(mix(randomTissue(a+w),randomTissue(a+u+w),f.x),mix(randomTissue(a+v+w),randomTissue(a+u+v+w),f.x),f.y),f.z);
     }
    `+shader.fragmentShader.replace('#include <color_fragment>',`#include <color_fragment>
     float tissue=organicNoise(organicPos*2.)*.45+organicNoise(organicPos*7.)*.32+organicNoise(organicPos*19.)*.23;
     diffuseColor.rgb*=vec3(.94,.90,.91)+vec3(.27,.32,.31)*(tissue-.4);`);
   };
  }

  const obj=new T.Mesh(geometry,mat);obj.userData={owner,col};obj.renderOrder=owner==='skin'?3:opacity<1?1:0;
  root.add(obj);parts.push(obj);return obj
 }
 function bulb(c,x,y,z,w,h,d,rz=0,opacity=1,warp=null){
  const close=owner.startsWith("focus-"),g=new T.SphereGeometry(1,close?(owner==="focus-brain"&&warp?156:48):warp?44:18,close?(owner==="focus-brain"&&warp?108:32):warp?30:12),p=g.attributes.position;
  if(warp){for(let i=0;i<p.count;i++)p.setXYZ(i,...warp(p.getX(i),p.getY(i),p.getZ(i)));g.computeVertexNormals()}
  const m=add(g,c,opacity);m.scale.set(w,h,d);m.position.copy(v(x,y,z));m.rotation.z=rz;return m
 }
 function tube(c,r,coords,op=1){
  const line=new T.CatmullRomCurve3(coords.map(point=>v(...point)));
  return add(new T.TubeGeometry(line,Math.max(12,coords.length*4),r,owner.startsWith("focus-")?16:9,false),c,op)
 }
 function loft(c,rows,warp=null,op=1){
  const n=44,steps=rows.length*4,vs=[],indices=[];
  const curves=[1,2,3,4].map(i=>new T.CatmullRomCurve3(rows.map(r=>new T.Vector3(r[i]||0,r[0],0)),false,'catmullrom',.45));
  for(let j=0;j<=steps;j++){
   const [a,b,d,f]=curves.map(q=>q.getPoint(j/steps));
   for(let k=0;k<n;k++){
    const th=tau*k/n,co=cos(th),si=sin(th);
    let pt=[a.x+b.x*co,a.y,f.x+d.x*si];
    if(warp)pt=warp(...pt,co,si,j/steps);
    vs.push(pt[0],-pt[1],pt[2]);
    if(j){let i=(j-1)*n+k,u=(j-1)*n+(k+1)%n;indices.push(i,u,i+n,i+n,u,u+n)}
   }
  }
  const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(vs,3));g.setIndex(indices);g.computeVertexNormals();return add(g,c,op)
 }
 const skin='#61cdda',bone='#87d2df',red='#e95652',blue='#579ce3';
 loft(skin,[[0,0,.05,.05],[.8,0,3.9,5],[3,0,6.7,8],[7,0,7.6,9.4],[10,0,7.65,9.5],[13,0,7.1,9,1],[16,0,6.7,8,1.9],[19.8,0,5.2,6.2,3],[22,0,3.2,4,4.8],[22.9,0,.2,.2,7]],(x,y,z,u,w)=>[x,y,z+(w>0?Math.exp(-x*x/2-((y-14.6)**2)/6)*2.3-.95*Math.exp(-((Math.abs(x)-3)**2)/5-((y-12)**2)/1.5)+.45*Math.exp(-((y-18)**2)) :0)]);
 loft(skin,[[16,0,4,6,-3],[24,0,5.3,6,-1],[27,0,6.6,6.7,-1],[30,0,14,8,-1],[33,0,20,9],[37,0,20,10],[42,0,17.2,11],[48,0,16.6,11.6],[55,0,15.5,11.4],[65,0,13.1,10.2],[70,0,13.5,10],[76,0,15,11],[85,0,16.7,11.9,-1],[90,0,15.9,11.7,-1.5],[95,0,11,9,-1],[99,0,4,4],[100,0,.1,.1]]);
 for(const s of [-1,1]){
  bulb(skin,s*7.45,13,0,1.1,2.5,1.6);
  loft(skin,[[30,17*s,.1,.1],[31.2,18*s,3.7,4],[35,19*s,5.7,6.4],[41,20*s,5.2,6],[50,22*s,4.65,5.9],[59,24.6*s,3.9,4.25,-1],[63,25.4*s,4.4,4.75],[68,26.8*s,4.2,4.45,1],[81,30.1*s,2.65,2.5,3],[85,31*s,2.4,2.2,4],[90,32*s,3.5,1.95,4.6],[94,32.8*s,3.4,1.8,4.9],[96,33.2*s,.35,.3,5]]);
  for(let i=0;i<4;i++)bulb(skin,(30.9+1.56*i)*s,97,5,.88,[4.1,4.8,4.45,3.5][i],1,.18*s);
  bulb(skin,28.7*s,91.7,5.5,1.2,4.15,1.25,-.41*s);
  loft(skin,[[82,8.4*s,6.9,8.6,-1],[89,8.6*s,8.6,11.3,-1],[99,9*s,8.4,10],[108,9.4*s,7.45,9.1],[121,9.94*s,5.65,6.3,1],[128,10.1*s,5.2,5.85,1.8],[132,10.3*s,4.95,5.3,1.3],[141,11.4*s,5.65,6.4,-1.2],[149,12*s,5,5.5,-1],[164,12.3*s,3.1,3.3,-.35],[170,12.5*s,3.2,3.55,-.55],[175,12.5*s,3.6,4,0],[178,12.6*s,2.7,3,1],[179,12.6*s,.2,.2,1]]);
  loft(skin,[[170,s*12.4,2,2,1],[174,s*12.8,3.85,8,4],[177,s*13.4,4.35,11.1,6],[179.5,s*13.7,4.45,11,6],[180,13.5*s,.1,.1,6]]);
 }
 owner='frame';
 tube(bone,1.25,[[0,14,-4],[0,26,-4],[0,46,-9],[0,67,-6],[0,82,-7],[0,95,-6]],.26);
 for(let k=0;k<23;k++)bulb(bone,0,21+2.7*k,-6-(k<5?-1:k<14?2:0),1.75,1.08,1.9,0,.19);
 for(let s of [-1,1]){
  for(let i=0;i<10;i++){
   let y=32+2.45*i,w=10+5*sin(.3*i),d=8+1.3*sin(.32*i);
   tube(bone,.39,[[s,y,-7],[s*w*.66,y+.2,-d],[s*w,y+1,0],[s*w*.78,y+3,d*.78],[s*(i>6?1+(i-6)*2:1),y+2.7,d+.6]],.115)
  }
  tube(bone,.75,[[s*1.5,33,8],[s*9,31.3,6],[s*17.7,33,2]],.32);
  tube(bone,1.1,[[s*18,35,0],[s*21.5,46,.25],[s*24.6,59,-1]],.19);
  for(let a of [-1,1])tube(bone,.68,[[s*24.6+a,60,-1],[s*27+a,70,1],[s*31+a,85,4]],.19);
  tube(bone,1.55,[[s*6,87,-1],[s*11.5,91,-.5],[s*10,109,1],[s*10,128,1]],.19);
  tube(bone,1.28,[[s*10,131,1.7],[s*12,150,1],[s*12.5,173,1]],.19);
  tube(bone,1.65,[[s*3,89,-4],[s*11,86,-5],[s*13,79,-4],[s*6,81,-5],[0,86,-7]],.18);
  for(let y of [35,59,129])bulb(bone,s*(y<40?18:y<80?24.6:10),y,0,2.6,2.3,2.3,0,.18);
 }
 owner='vessels';
 tube(red,.92,[[2,42,1],[2,34,0],[-1,34,-4],[-1,44,-5],[-1,72,-4],[0,80,-4]],.85);
 tube(blue,.92,[[-3,27,0],[-3,46,0],[-3,61,-3],[-3,78,-4]],.75);
 for(let s of [-1,1]){
  tube(red,.46,[[0,36,-2],[s*2.9,30,0],[s*3.3,21,1],[s*3,15,2]],.78);
  tube(red,.37,[[0,35,-2],[s*15,33,1],[s*21,44,2],[s*24,60,1],[s*30,84,4]],.67);
  tube(blue,.42,[[-3,34,0],[s*16,35,-1],[s*20,48,0],[s*23.5,60,0],[s*29.4,84,4]],.64);
  tube(red,.5,[[0,79,-4],[s*7,86,1],[s*7.8,104,4],[s*9,129,-1],[s*12,150,0],[s*12,172,0]],.57)
 }
 owner='brain';
 for(let s of [-1,1]){
  bulb('#e49c92',s*3.2,7,.1,3.55,5.95,8.4,0,1,(x,y,z)=>{
   const f=1+.042*sin(18*y+3*sin(6*z)+sin(x*9))+.024*cos(z*24+x*8+cos(y*10));return [x*f,y*f,z*f]
  });
  for(let i=0;i<6;i++){
   let a=1.35+i*.9;
   tube('#f2b9aa',.37,[[s*.7,a+1.56,5],[s*2.4,a+.35,6.35],[s*3.95,a+.5,6.44],[s*5,a+1.7,5.9],[s*5.9,a+2.5,3.7]],.85)
  }
  bulb('#bc7f7f',s*2.1,12,-4.3,2.66,2.7,3.55);
 }
 tube('#e3a097',1.25,[[0,9,0],[0,13,-2],[0,20,-4]]);
 owner='eyes';
 for(let s of [-1,1]){
  bulb('#dcf3f7',s*3.16,12.4,7.65,1.18,1.1,1.2);bulb('#168798',s*3.16,12.4,8.74,.56,.56,.28);bulb('#122838',s*3.16,12.4,8.99,.26,.26,.08)
 }
 owner='lungs';
 tube('#b4c9bb',1.22,[[0,19,3],[0,31,1.7],[0,37,1]]);
 for(let j=0;j<12;j++)bulb('#d6e3d8',0,23+j,3-(j+4)*.12,1.38,.21,1.32);
 for(let s of [-1,1]){
  const col=s===1?'#c78187':'#d78e90';
  loft(col,[[29.3,6*s,.1,.1],[31,6.5*s,2.8,3.9],[35,7.9*s,5,6.2],[42,8.5*s,6.2,8.65],[49,9*s,5.93,8.4],[53.5,9.3*s,5.55,7.3],[55,9.5*s,4.6,5.4],[55.9,9*s,.1,.1]],(x,y,z,u,w,h)=>[x+(s===1&&u<0?3.2*Math.exp(-((y-46)**2)/39)*-u:0),y+(h>.6?3*(h-.6)*(s*u-w):0),z-1.1]);
  tube('#a55762',.19,[[s*4.7,50,4.5],[s*8,47,7.55],[s*12.1,44.5,6.3],[s*14.55,41.5,1]]);
  for(let i=0;i<3;i++){
   tube('#f4c2b1',.28,[[0,36,2],[s*3,38,4.7],[s*7,39,7.4],[s*(8.6+i*1.7),36+i*4,6.55]],.79);
  }
 }
 owner='thyroid';
 bulb('#f7aa5d',0,25,4.6,2.8,1.1,1);
 for(let s of [-1,1])bulb('#f8ad59',s*2.3,24.6,3.75,1.46,3.3,1.8,.27*s);
 owner='heart';
 loft('#cc374e',[[38,1,1,1,4],[40,1,4.32,3.9,4],[44,1.6,5.25,4.1,5.65],[48,3.25,4.72,3.78,5.75],[51.65,5.25,2.4,2,6.3],[53,6.2,.15,.15,6.3]]);
 bulb('#b83250',-2.3,41.5,5,2.67,3.14,3.35);bulb('#e8535b',4.62,41.1,4,2.75,2.8,3.1);
 tube('#e85e56',1.24,[[1,41,6],[.8,36,4],[2.55,35,1],[3.7,37,-2],[3,42,-4]]);
 tube('#557dcc',1.04,[[1,43,8],[2.54,39,7],[5.62,38,3],[7,39,2]]);
 tube('#5382c7',1.18,[[-3,35,3],[-3,39,4],[-2,42,4]]);
 tube('#ff9275',.24,[[-.2,40,8.2],[2,43,9.9],[2.7,46,10.1],[4.64,49,9.42],[5.9,51,8.4]]);
 tube('#f49974',.15,[[2,43,10],[.8,45,9.94],[.65,47,9.16]]);
 owner='liver';
 loft('#a3483f',[[52.5,-6,.1,.1,1],[54,-5.6,6.5,5.8,2],[57,-4,10,7.4,2.55],[60,-3.4,10,6.7,3],[63,-6,7,5.4,2.1],[66,-9,3.5,3,1],[67,-10,.1,.2,1]],(x,y,z,u,w,h)=>[x,y+u*1.8,z]);
 tube('#ed986b',.16,[[-4,54,7],[-3,58,10.05],[-3.4,63,7.7]]);
 bulb('#819c50',-6,63,5,1.46,3.36,1.5,-.4);
 owner='stomach';
 tube('#f3b393',1,[[0,24,-1],[0,40,-2],[.3,51,-1],[4,58,2]]);
 loft('#f18d76',[[53,10,.1,.1],[54,10,2,2,1],[57,9.7,4.13,4.55,2],[62,9,4.25,4.6,3],[65,7.54,4,3.86,3.1],[67,5.1,4.35,2.67,2.8],[68.7,3.3,4.2,2,2.35],[70,2.7,.12,.1,2.2]]);
 tube('#e49878',1.36,[[2,68,2],[-2,66,2],[-4,68,1],[-2,71,1]]);
 owner='pancreas';
 for(let i=0;i<10;i++)bulb('#f3bd5e',-3+1.4*i,66-.39*i,-.9,2.1,2.55-.12*i,1.5,.3);
 owner='kidneys';
 for(let s of [-1,1]){
  const h=s===1?62.3:64.5;
  bulb('#b43d44',s*8.5,h,-5.5,3.45,5.6,3.1,.19*s,1,(x,y,z)=>[x+(x*s<0?.48*s*Math.exp(-y*y*10)*Math.abs(x):0),y,z]);
  tube(red,.52,[[0,64,-4],[s*4,64,-3],[s*7,h-.35,-4]]);
  tube(blue,.49,[[-2,65,-4],[s*3,65,-4],[s*7,h+.59,-4]]);
  tube('#e1bd80',.26,[[s*7.4,h,-5],[s*5.4,h+6,-4],[s*4,80,-5],[s*3,88,2]]);
 }
 owner='bowel';
 const route=[[0,69,2],[-5,68,3],[-10,70.5,3],[-10,78,4],[-8,83,5]];
 tube('#d09371',2,route);
 const colon=[[-9.4,83,5],[-11,77,5],[-10.7,69,5],[-5,69,6],[3,71,6],[10.31,68,4],[11,75,4],[10,82,3],[6,86,2],[1.4,84,0],[0,92,-2]];
 tube('#cd8165',1.82,colon);
 const curve=new T.CatmullRomCurve3(colon.map(p=>v(...p)));
 for(let i=0;i<33;i++){let p=curve.getPointAt(i/33);bulb('#de9775',p.x,-p.y,p.z,2.03,2.09,2.12)}
 tube('#f5b189',1.45,[[-7,72,3],[0,73,4],[7,73,4],[6,75,5],[-6,75,5],[-6,78,5],[5,78,6],[6,81,5],[-5,81,5],[-4,83,4],[1,84,2]]);
 owner='bladder';
 bulb('#e6ab77',0,90,4,4.2,4.4,3.6,0,1,(x,y,z)=>[x*(.9+.24*y),y,z]);tube('#e6ab77',.65,[[0,93,4],[0,96,4],[0,98,3]]);

 // Each study model has a local coordinate space. Geometry is created on first inspection.
 let land=0,focusId='',labels=[],built=new Set();
 function makeStudy(id){
  if(built.has(id))return;
  built.add(id);owner='focus-'+id;
  const R='#cf413a',V='#557eb9',flesh='#cb6457',cream='#edd2af',vein='#8b3f46',both=[-1,1];
  const ridges=(am,fr)=>(x,y,z)=>{let d=1+am*(sin(x*fr+sin(y*fr*.69))*sin(z*fr+1.7*y)+.45*sin(y*fr*1.5-z*6));return [x*d,y*d,z*d]};
  function vessel(c,r,q){
   tube(c,r,q);
   for(const k of [0,q.length-1]){const [x,y,z]=q[k];bulb(c,x,y,z,r,r,r)}
  }
  function windpipe(x,y0,y1,z,r){
   tube('#c39c86',r,[[x,y0,z],[x,y1,z]]);
   for(let y=y0;y<y1;y+=.6)tube(cream,.2,Array.from({length:13},(_,i)=>[x+r*sin((i-6)*.39),y,z+r*cos((i-6)*.39)]))
  }
  if(id==='heart'){
   loft('#b8463d',[[-2.95,0,.1,.1],[-2.5,.25,2.6,2],[-1,0,4.1,2.84],[.6,0,4.65,3.21],[2.1,.44,4.1,2.86],[3.7,1.35,3.11,2.35],[5.5,2.51,1.77,1.52,.28],[6.34,2.96,.96,.83,.48],[6.69,3.04,.02,.02,.58]],(x,y,z,u,w)=>[x,y,z+.08*sin(6*u+y)*w]);
   bulb('#ae463f',1,-2,-1.64,3,1.87,1.53);
   tube(V,.87,[[-3.65,3,-1],[-3.6,-1,-.8],[-3.57,-3.9,-.2],[-3.6,-6.3,-.24]]);
   bulb('#ad534f',-3.57,-1.34,.03,1.7,2.46,1.91,-.12,1,ridges(.024,9));
   tube(R,1.02,[[-.92,-1.2,.56],[-1.32,-4.96,.57],[-.27,-6.09,.2],[1.48,-5.94,-.79],[2.07,-4.45,-2.21],[1.53,3.38,-2.72]]);
   for(let j=0;j<3;j++)tube(R,.36+(.09*(j===0)),[[-.81+j*.94,-5.99,.25-j*.49],[-1.45+j*1.37,-7.58,.26-j*.52],[-1.85+j*1.83,-8.31+.19*j,.1-j*.49]]);
   tube(R,.32,[[-1.53,-7.63,.3],[-2.4,-7.77,.3],[-3.32,-7.72,.06]]);
   for(let s of both){
    for(let y of [-2.91,-1.75])tube('#cb6153',.44,[[0,y,-1.33],[3*s,y,-1.71],[5.41*s,y-.37,-1.79]]);
    tube(V,.76,[[1.71,-3.57,.88],[3.1*s,-3.92,-.52],[5.9*s,-4.06,-.95]])
   }
   tube('#668bbb',1.02,[[-.36,.1,2.09],[.08,-1.93,2.42],[1.31,-3.26,1.63],[1.61,-3.7,.27]]);
   bulb('#bc594e',3.36,-1.97,.69,1.61,1.03,1.1,-.58,1,ridges(.084,8));
   bulb('#be594a',-2.41,-2.43,1.53,1.29,.69,.72,.45,1,ridges(.08,7));
   const track=[[1.37,-2.28,2.08],[1.39,-1.27,2.57],[1,.1,3.18],[1.21,1.49,3.1],[1.86,3.06,2.63],[2.22,4.52,2.19],[2.52,5.78,1.66],[3.15,6.42,1.08]];
   tube('#e59a59',.26,track);tube('#db3931',.14,track.map(([x,y,z])=>[x,y,z+.2]));tube('#5579a0',.111,track.map(([x,y,z])=>[x-.29,y,z+.12]));
   for(let s of both){
    tube('#de8f51',.2,[[s*1.31,-1.31,2.32],[s*2.91,-.6,2.09],[s*4.13,.71,1.55],[s*4.58,1.18,-.57],[s*3.43,1.32,-1.74]]);
    tube('#bd3024',.135,[[s*1.31,-1.31,2.48],[s*2.91,-.6,2.26],[s*4.13,.71,1.72],[s*4.68,1.18,-.57],[s*3.43,1.32,-1.87]]);
   }
   for(const q of [[[1,.1,3.37],[2,.36,3.08],[3.12,1.33,2.56],[3.8,2.54,1.85]],[[1.41,2.1,3.04],[2.46,2.69,2.8],[3.6,4.41,1.93]],[[1.8,3,2.72],[.38,2.84,2.75],[-1.17,2.5,2.62]],[[1,.1,3.24],[-.4,.78,3.19],[-1.2,2,2.94]], [[-2.86,-.59,2.19],[-2.51,.3,2.79],[-2.58,1.33,2.61],[-1.64,2.45,2.47],[-.61,3.72,1.91]]])tube('#e2523b',.074,q);
  }
  if(id==='brain'){
   tube('#e6b597',1.02,[[0,0,-1.9],[0,4,-1],[0,7.36,-1.27]]);
   bulb('#e8ac96',0,3.9,-.9,1.41,1.1,1.4);
   for(const s of both){
    bulb('#cf8975',s*2.05,2.61,-3.33,2.87,2.17,2.82,0,1,(x,y,z)=>{let a=1+.027*cos(31*y+4*z+sin(6*x));return [x*a,y,z*a]});
    bulb('#e6a38e',s*2.72,-1.44,0,3.58,4.78,6.91,0,1,(x,y,z)=>{
     const a=sin(11*y+2*sin(5*z+2*x)+sin(6*x)+.3*s),b=sin(10*z+2*sin(5*x-5*y)+sin(5*y)),d=sin(8*x+sin(8*y-4*z));
     const f=1-.078*Math.exp(-5*(a+.42*b)**2)-.061*Math.exp(-6*(b+d*.62)**2)+.024*d;
     return [s*Math.max(-.75,x*s*f*(1+.08*y)),y*f+.065*z,z*f]
    });
    bulb('#dd9780',s*4,.78,1.28,1.83,2.04,3.94,.12*s,1,ridges(.068,13));
    for(let t=0;t<3;t++)tube('#b4655b',.057,Array.from({length:11},(_,k)=>[s*(1.64+1.5*t+.3*sin(k)),1.8-k*.5,Math.sqrt(Math.max(.02,1-((3.2-k*.5)/4.7)**2-((-1.08+1.5*t+.3*sin(k))/3.32)**2))*6.75]));
   }
  }
  if(id==='eyes'){
   tube('#c9966b',.75,[[0,0,-4],[-.93,1,-7],[-3.9,1.5,-9.1]]);
   bulb('#efdfd5',0,0,0,5.4,5.4,5.43);bulb('#193e46',0,0,4.63,2.9,2.9,.98);
   bulb('#48918a',0,0,4.96,2.65,2.65,.65);
   for(let k=0;k<99;k++){
    let a=k*tau/99;
    tube(['#28555b','#71aa92','#cfaa5c','#326a68'][k%4],.036,[.9,1.64+.26*sin(k*17),2.29+.25*cos(k*1.5)].map((r,i)=>[r*sin(a+.02*i),r*cos(a+.02*i),5+.66*Math.sqrt(1-(r/2.65)**2)]))
   }
   bulb('#08171d',0,0,5.58,1.07,1.07,.19);bulb('#a4e6f9',0,0,4.68,2.98,2.98,1.31,0,.11);
   bulb('#ffffff',-.77,-1.12,5.93,.43,.22,.054,.64,.78);
   for(let i=0;i<19;i++)tube('#be6262',.024,Array.from({length:11},(_,k)=>{let t=.65+.105*k+.12*sin(i*11),a=tau*i/19+.034*sin(k*2+i);return [5.41*sin(t)*cos(a),5.41*sin(t)*sin(a),5.43*cos(t)]}))
  }
  if(id==='thyroid'){
   windpipe(0,-4.7,6.86,-2,1.75);
   loft('#e6c8a7',[[-7.66,0,2.7,1.51,-2],[-6.58,0,2.4,2,-2],[-4.52,0,1.83,1.79,-2]]);
   bulb('#b74938',0,1,.38,3.56,1.55,1.08,0,1,ridges(.032,13));
   for(const s of both){
    bulb('#b94735',s*3.14,-.36,0,1.94,5.03,2.07,-s*.074,1,(x,y,z)=>{let f=1-.26*y+.027*sin(26*x+cos(y*33))*cos(28*z);return [x*f,y,z*f]});
    tube(R,.21,[[s*4.76,-6.12,-1],[s*3.24,-4.61,.7],[s*3.34,-3.49,1.29],[s*2.7,-2.37,1.72]]);
    tube(V,.146,[[s*1.6,5.86,1.31],[s*1.9,3.37,1.41],[s*2.38,1.82,2.17],[s*3.5,.91,2.16],[s*3.66,-1.02,2.02]])
   }
  }
  if(id==='lungs'){
   windpipe(0,-7.7,-2.52,-.05,.76);
   for(const s of both){
    loft(s===1?'#cf7872':'#d77b73',[[-5.85,s*3.46,.06,.06],[-5.24,s*3.69,1.38,1.72],[-3.28,s*3.81,2.09,2.59],[-.87,s*3.83,2.62,3.09],[1.92,s*4,2.95,3.43],[5.45,s*4.38,2.93,3.58],[6.02,s*4.46,2.76,3.28],[5.34,s*4.41,.01,.01]],(x,y,z,u,w,t)=>{
     const g=Math.exp(-(((t-.52)*8)**2))*Math.max(0,-s*u);
     const groove=1-.042*Math.exp(-((y-1.4+1.38*(s*x-4)-.62*z)**2)*8)-(s===-1?.033*Math.exp(-((y+.04)**2)*19):0);
     return [x+(s===1?1.94:-.42)*g,y+u*s*1.07*t*t,z*groove]
    });
    tube(vein,.054,[[s*6.77,.32,.53],[s*6.36,1.1,2],[s*5.34,2.36,3.09],[s*4.17,3.37,3.47],[s*2.55,4.34,2.84]]);
    vessel(cream,.58,[[0,-2.8,0],[s*1.41,-1.46,.88],[s*3.34,-.38,1.2]]);
    tube(V,.42,[[0,-.2,-.46],[s*1.43,.31,.8],[s*3.25,1.42,1.1]]);
    tube(R,.39,[[0,.66,-.34],[s*1.56,1.4,.56],[s*3.2,2,1.07]])
   }
   tube(vein,.051,[[-6.69,.06,.19],[-5.93,.08,2.21],[-4,.1,3.12],[-2.6,.05,2.77],[-1.55,-.15,1.64]])
  }
  if(id==='liver'){
   loft('#943b35',[[-4.86,-2.21,.01,.01],[-4.26,-1,3.87,2.16],[-2.48,-.32,6.97,3.36],[-.68,0,7.69,3.81],[1,-.23,7.3,3.06],[2.05,-1.1,6.4,2.28],[2.98,-3.43,3.9,1.53],[4.47,-5.37,1.67,.84],[4.83,-5.63,.02,.01]],(x,y,z)=>[x,y-.32*x*(1+sin(.51*y))*.6,z*(1-.043*x)-.38*Math.exp(-6*(x-.23)**2)]);
   tube('#e7aa83',.12,[[.03,-4.52,.71],[.06,-3.86,2.61],[.15,-2.48,3.39],[.36,-1.27,3.74],[.61,-.12,3.61],[.9,1.42,2.03]]);
   bulb('#6c853f',-2.61,3.16,1.37,.88,1.83,.76,-.48);
   tube('#849440',.24,[[-2.14,2.07,1.36],[-1.45,2.61,1],[-.63,3,.53],[-.73,5.41,.4]]);
   tube('#849440',.18,[[.39,.4,.6],[-.51,1.56,.54],[-.63,3,.53]]);
   tube(V,.66,[[1.6,5.01,-1.67],[1.1,3,-1.21],[.86,1.86,-.51],[2,-.75,-.5]]);
   tube(R,.39,[[-.09,4.75,-1.27],[.17,2.98,-1],[-.28,2.02,-.24],[-1.74,.45,-.12]]);
   tube('#537da4',.77,[[-1.1,-5.72,-2.6],[-1,-.1,-2.42],[-.79,3.7,-2.63]])
  }
  if(id==='stomach'){
   tube('#d18a6a',1,[[-.62,-7.57,0],[-.58,-5,0],[.11,-2,0],[.78,-.87,0]]);
   loft('#dc8770',[[-5.29,3.44,.03,.03],[-4.81,3.33,1.66,1.5],[-3.29,2.82,3.3,2.39],[-1.6,3.14,3.42,2.87],[.22,3.38,3.24,2.75],[1.65,3.02,3.07,2.54],[3.15,1.96,3.24,2.29],[4.34,1.41,2.45,1.58],[4.96,1.56,.01,.01]]);
   vessel('#da8369',1.67,[[1.72,3.15,0],[-.16,3.4,.22],[-1.88,2.99,.38],[-2.17,2.91,.28]]);
   vessel('#c47759',1.22,[[-2.16,2.67,.17],[-3.49,2.34,.26],[-4.11,2.35,.32]]);
   tube('#d7a172',1.03,[[-4,2.35,.32],[-5.7,2.64,.1],[-6.29,4.28,0],[-5.67,6.41,-.2],[-3.73,6.81,-.51]]);
   tube(vein,.12,[[-1,-4.52,.82],[.12,-2.26,1.63],[.46,.2,1.31],[-.09,1.84,1.43],[-2.1,1.76,1.07],[-3.9,1.46,.98]]);
   tube(R,.14,[[6,-3.23,.68],[6.54,-1.12,.65],[6.38,.32,1.06],[5.3,2.67,1.34],[3.31,4.21,1.17],[1.42,4.85,1.1],[-1.2,4.48,1.39],[-3.68,3.64,.88]]);
   for(let j=0;j<4;j++)tube('#bc5445',.052,[[6.42-.22*j*j,-1+j*1.61,1.16],[5.61-.23*j*j,-1.13+j*1.49,2.24],[4.51-.24*j*j,-1.47+j*1.38,2.58]])
  }
  if(id==='pancreas'){
   tube('#d48661',1.12,[[-4.13,-2.39,-.16],[-6.4,-1.5,-.27],[-6.7,1.4,0],[-6,3.48,0],[-4.33,4.64,0],[-2.04,4.42,-.94],[1.9,3.6,-2.4]]);
   bulb('#db9d52',-4,.77,.1,2.1,2.58,1.72,-.31,1,ridges(.062,13));
   bulb('#e3a55e',-2.9,2.91,-.53,1.95,.81,1.16,.29);
   vessel('#daa153',1.26,[[-4,0,0],[.21,-.13,.08],[4.4,-1.46,0],[6.54,-2.53,0]]);
   for(let i=0;i<24;i++)for(let k=0;k<7;k++){
    let t=i/24,x=-5.23+12.23*t,y=.28-.16*x-.037*x*x+(x< -2?.6:0),a=k*tau/7+i*.18,d=(x< -2?1.36:.89)*(1.14-.26*t);
    bulb(['#df9d59','#edb56c','#e1a65e'][i%3],x,y+cos(a)*d,sin(a)*d,.67+.11*sin(i),.52+.17*cos(i*k),.56,0,1,ridges(.11,7))
   }
   tube('#fff1bd',.138,[[6.68,-2.39,1.19],[4,-1.24,1.52],[1,.18,1.75],[-2,.84,1.99],[-4,1.21,2.16],[-5.88,1.65,.67]]);
   tube('#839849',.24,[[-5.44,-4.46,.3],[-5.22,-2.01,1.47],[-5.15,.24,1.93],[-5.88,1.65,.67]]);
   for(let x=-4;x<6;x++)tube('#ffe2a2',.066,[[x,.46-x*.33,1.71-.08*x],[x+.21,-.06-x*.33,1.59-.08*x],[x+.56,-.82-x*.33,1.05-.09*x]])
  }
  if(id==='kidneys'){
   for(const s of both){
    let f=-s*.68;
    bulb('#a44037',s*4.84,-.95+f,0,2.65,4.3,2.34,s*.15,1,(x,y,z)=>[x+s*1.26*Math.exp(-15*y*y)*Math.max(0,-s*x)**3,y,z*(1+.08*y)]);
    bulb(cream,s*3.37,-.2+f,.01,.98,1.22,.65,.12*s);
    tube('#e7bf93',.29,[[s*3.62,-.64+f,.09],[s*3.18,1+f,.24],[s*3.13,3.38,.46],[s*2.88,6.8,.24]]);
    tube(R,.47,[[.74,-2.1,-.65],[s*1.52,-1.37+f,-.48],[s*4.06,-.95+f,-.36]]);
    tube(V,.57,[[-.64,-.71,1.05],[s*1.53,-.45+f,1.29],[s*4.24,-.57+f,.76]]);
    for(let k of both)tube(R,.25,[[s*2.93,-1+f,-.52],[s*3.51,-.72+f+k*.74,-.28],[s*3.78,-.71+f+k*1.54,-.05]])
   }
   tube(V,.75,[[-.85,-6.81,.01],[-.89,-1,.19],[-.77,4.7,0]]);tube(R,.75,[[.85,-6.81,-.55],[.83,-1,-.53],[.78,4.7,-.58]])
  }
  if(id==='bowel'){
   const col=[[-5.55,4.08,0],[-5.83,-.25,0],[-5.58,-4.52,.21],[-3.71,-5.03,.54],[.24,-4.11,.92],[3.81,-4.87,.41],[5.56,-5.43,-.05],[5.82,-2.09,0],[5.68,1.49,.02],[5.11,4.2,.77],[2.97,4.63,1],[1.1,3.91,.9],[.14,5.52,-.46],[.18,7.46,-.46]];
   tube('#ae5949',1.03,col);let path=new T.CatmullRomCurve3(col.map(p=>v(...p)));
   for(let j=0;j<39;j++){
    let t=path.getPointAt(j/40);bulb('#cb7962',t.x,-t.y,t.z,1.26,1.25,1.34)
   }
   tube('#e4a97c',.078,col.map(([x,y,z])=>[x,-.04+y,z+1.309]));
   tube('#b25246',.27,[[-5.71,4.48,.39],[-5.67,5.51,.24],[-4.71,6.12,.32],[-4.46,6.96,.47]]);
   for(let i=0;i<2;i++){
    let q=Array.from({length:54},(_,k)=>{let t=k/53;return [(3.13+.51*sin(19*t))*cos(t*4.75*Math.PI+i*.49)+.42*sin(31*t),-2.81+6.43*t+.51*sin(16*t+i)+.58*cos(29*t),.83-i*1.31+.64*sin(18*t+2*i)+.41*sin(t*42)]});
    q.push([-4.73,2.68,.56]);vessel(i?'#bf6c58':'#e89c78',.72,q)
   }
  }
  if(id==='bladder'){
   for(const s of both)tube('#e8bb8e',.36,[[s*4.74,-7.21,-1.37],[s*4.59,-4.31,-1.18],[s*4.02,.32,-1.55],[s*2.36,2.18,-1]]);
   tube('#dda378',.71,[[0,3,0],[0,4.56,0],[0,7.11,.29]]);
   loft('#c77557',[[-4.57,0,.02,.02],[-4.32,0,1.92,1.76],[-3.34,0,3.68,2.64],[-1.07,0,4.72,3.36],[1.44,0,4.07,3.21],[3.07,0,2.49,2.14],[4.32,0,.78,.84]],(x,y,z,u,w,t)=>[x,y,z+.051*sin(u*19+t*11)*w]);
   for(let s of both){
    tube('#aa493e',.111,[[.85*s,4.03,.64],[2.21*s,2.48,2.11],[3.52*s,.58,2.12],[3.64*s,-1.69,2.03],[2.28*s,-3.63,1.81]]);
    tube('#96493f',.061,[[3.52*s,.58,2.12],[2.38*s,.06,2.89],[1.42*s,-1.42,3.25],[.61*s,-2.74,2.97]]);
    tube('#95584e',.063,[[2.21*s,2.48,2.11],[1.38*s,1.83,2.78],[1.1*s,.61,3.26]])
   }
  }
 }
 function drawLandmarks(solo){
  const model=organs[selected],id=solo?model.id:'';
  if(id!==focusId){
   focusId=id;labels.forEach(btn=>btn.remove());labels=[];
   if(solo)labels=model.parts.map(([name],k)=>{
    const btn=document.createElement('button');btn.type='button';btn.className='h-tag h-land';btn.dataset.land=k;btn.textContent=name;btn.onclick=()=>onLand(k);stage.appendChild(btn);return btn
   })
  }
  let out='',n=model.parts.length,n1=({heart:3,bowel:3})[model.id]||Math.floor(n/2),pad=width<520?5:16;
  const all=model.parts.map((p,k)=>({p:proj(v(...p[1])),k}));
  const layout=[all.slice(0,n1),all.slice(n1)];
  const swapped=cos(yaw)<0;
  for(let group of layout)group.sort((a,b)=>a.p[1]-b.p[1]);
  labels.forEach((btn,k)=>{
   const [x,y]=all[k].p,left=(k<n1)!==swapped,now=k===land,group=layout[k<n1?0:1];
   btn.hidden=!show;
   if(!show)return;
   btn.setAttribute('aria-pressed',String(now));
   let dy=height*(.113+.775*group.indexOf(all[k])/(group.length-1));btn.style[left?'right':'left']='auto';
   btn.style.top=dy+'px';btn.style[left?'left':'right']=pad+'px';
   const end=left?pad+btn.offsetWidth:width-pad-btn.offsetWidth,dx=left?1:-1;
   out+=`<g class="${now?'hot':''}"><path d="M${x} ${y} L${end+dx*12} ${dy} H${end}"/><circle cx="${x}" cy="${y}" r="${now?5:3}"/>${now?`<circle cx="${x}" cy="${y}" r="10" style="fill:none;stroke:#fed996"/>`:''}</g>`
  });return out
 }

 // Additional meshes share the crown-based coordinate system of the body.
 const ready25=new Set();
 function extend25(key){
  if(ready25.has(key))return;
  ready25.add(key);owner=key;
  const LR=[-1,1],ivory='#f1d7ae',wine='#b94750',carmine='#df6657',nerve='#fada78',ly='#94cb6b',pink='#ce7467';
  function spindle(c,a,b,w,d=w,thick=1){
    const x=v(...a),y=v(...b),ctr=x.clone().lerp(y,.5),m=bulb(c,0,0,0,w,x.distanceTo(y)*.52*thick,d);
    m.position.copy(ctr);m.quaternion.setFromUnitVectors(new T.Vector3(0,1,0),y.sub(x).normalize());return m
  }
  const wire=(c,r,...points)=>tube(c,r,points);
  if(key==='skeletal'){
   bulb(ivory,0,8,-.65,6.98,7.64,8.15);
   loft(ivory,[[8,0,6.21,5.5,2],[13,0,5.32,5.6,2],[16,0,4.6,4.9,2.3],[19,0,3.72,3.2,3.9],[20.5,0,.4,.6,5]]);
   bulb('#725842',0,14.15,7.19,.93,1.47,.7);wire(ivory,1.04,[0,34,9],[0,42,10],[0,49,10]);bulb(ivory,0,34.1,8.9,2.3,2,1.17);
   for(let s of LR){
    bulb('#684d39',s*2.9,11.86,6.65,1.97,1.95,1.28);
    wire(ivory,.71,[s*5.32,13.1,2],[s*4.6,18,5.1],[s*2.66,20,6.92],[0,20,7.18]);
    for(let i=0;i<5;i++)bulb('#fff0db',s*(.27+i*.62),17.45,7.31-.08*i,.31,.68,.4);
    spindle(ivory,[s*13,32,-5],[s*8,45,-8],4.4,1.6);
    for(let n of [0,1])wire(ivory,.37,[s,55+n*2,-6],[s*8,56+n*2,-6],[s*11,57+n*2,-3]);
    bulb(ivory,s*8,84,-4.8,6.08,5.8,2.82,-s*.5);wire(ivory,1.36,[0,94,5],[s*5.8,93,3],[s*9,89,-2],[s*8,94,-4],[s*4.31,97,-2],[0,94,5]);
    wire(ivory,.71,[s*12.4,132,0],[s*14.11,151,.12],[s*14.54,173,0]);bulb(ivory,s*10.1,129,3.15,1.81,2.22,.93);
    for(let k of [-1,1]){
     bulb(ivory,10*s+k*1.23,127.28,1,1.47,1.71,1.74);
     bulb(ivory,10*s+k*1.1,131.42,1,1.55,1.37,1.58)
    }
    for(let k=-2;k<3;k++){
     const x=32+k*1.21;
     wire(ivory,.38,[31*s,85,4],[s*x,92,4.66],[s*(x+.61),97-Math.abs(k),5]);
     wire(ivory,.48,[s*12.5,173,1],[s*(13+k*1.32),177,9],[s*(13.33+k*1.66),178,16-Math.abs(k)]);
    }
    bulb(ivory,12.4*s,175,1,2.5,2.6,3.08)
   }
  }
  if(key==='muscular'){
   for(let s of LR){
    const A=(x,y,z)=>[s*x,y,z],mus=(c,a,b,w,d)=>spindle(c,A(...a),A(...b),w,d);
    mus('#d48364',[5.2,15,-1],[2.4,31,4],1.44,1.2);
    mus('#ad454c',[2,23,-4],[18,36,-4],3.17,2);
    mus('#aa4143',[3,27,-4],[3,53,-8],3.7,2.2);
    mus(wine,[17.2,30,0],[21.6,44,1],5.28,4.44);
    for(let i=0;i<6;i++)mus(i%2?'#cb554c':carmine,[.8,34+i*2.35,8.63],[17,38.2+i*.66,4.2],1.42,2.47);
    mus(wine,[13,40,-6],[4,72,-6],6.45,2.88);
    mus('#e16d56',[19.1,39,2],[24.54,58,2],3.45,2.83);
    mus('#b24141',[19.1,38,-2],[24.82,58,-2.23],3.27,2.78);
    for(let j=-1;j<2;j++)mus(j===0?carmine:wine,[24.33+j*1.67,58,0],[30.4+j,82,4],1.63,3.41);
    mus('#e5b39a',[30.26,78,3.71],[31.8,92,4.47],1.65,1.3);
    mus('#bb5043',[11.31,47,4.2],[8.32,81,4.21],5.64,3.98);
    for(let i=0;i<5;i++)bulb(i%2?wine:'#ce5645',s*3.71,49.72+i*6.04,8.38-i*.29,3.58,3.14,1.9);
    mus('#aa3943',[8,76,-5],[10.27,98,-4],6.6,4.53);
    mus('#cb514c',[7.48,79,2.78],[8.16,95,3.89],6.52,3.63);
    for(let j=-1;j<=1;j++){
     mus(j===0?'#de6352':wine,[8.82+j*4.05,89,3.8],[10+j*1.45,127,3.3],2.88,3.08);
     mus('#a64243',[8.82+j*3.22,91,-4],[10+j*1.5,128,-1],2.46,2.86)
    }
    mus('#e3a78a',[14,89,5.1],[6.3,127,5.29],1.07,.89);
    mus(ivory,[10,124,4],[10.06,134,4],1.62,1.12);
    for(let j of LR)mus(j===1?wine:carmine,[10.43+j*1.54,130,-1],[12.44+j*.4,159,-2.11],2.78,3.86);
    mus('#c05849',[12.21,134,3],[13.8,169,2.3],2.14,2.5);
    mus('#ffe0bf',[12,152,-3],[12.5,175,-1.5],1.21,1);
    mus('#be604a',[12.31,170,.73],[13.22,178,14],3.01,2.04)
   }
  }
  if(key==='nervous'){
   wire(nerve,.96,[0,15,-3],[0,29,-4],[0,48,-8],[0,68,-5]);
   for(let s of LR){
    const N=(r,...q)=>tube(nerve,r,q.map(([x,y,z])=>[x*s,y,z]));
    N(.49,[3,12,7],[1,11,3],[.3,10,.5]);
    N(.34,[1,15,-3],[3,16,-.1],[5,15,3],[5,18,4]);
    N(.27,[2,15,-1],[3,23,0],[4,35,2],[3,43,3],[2,58,3],[6,63,3]);
    for(let i=0;i<5;i++)N(.34,[0,23+i*2,-4],[4,27+i*1.73,-1],[11,32+i*.46,0],[16,36,1]);
    for(let j=-1;j<=1;j++){
     N(.39,[13,34,0],[19+j,38,0],[24+j*2,58,0],[29+j,77,3],[32+j*1.33,94,4]);
     N(.33,[0,66,-5],[1+j*.74,76,-5],[5+j,84,-2],[8,90,-3])
    }
    for(let i=0;i<12;i++){
     let y=34+i*2.73;N(.17,[0,y,-6],[8,y+1,-7],[13,y+2,0],[9,y+4,6])
    }
    N(.78,[6,82,-3],[9,92,-4],[10,111,-3],[10,128,-2],[11,145,-2],[12,171,-1],[13,177,12]);
    N(.34,[2,68,-4],[6,78,-2],[8,95,3],[9,121,2],[10,132,2]);
    N(.31,[10,121,-2],[13,132,1],[14.3,149,1],[14.3,173,1],[15,178,11])
   }
  }
  if(key==='vascular'){
   for(let s of LR){
    const W=(c,r,...q)=>tube(c,r,q.map(([x,y,z])=>[x*s,y,z]));
    W(blue,.65,[3*s*-1,76,-4],[6,85,0],[7.1,106,3],[8.8,129,-2],[11,145,-1],[11,172,0]);
    W(blue,.5,[-3*s,34,0],[4.31,24,.5],[4,15,-1],[5,12,-2]);
    W(red,.44,[3,15,2],[4,10,2],[2,6,4],[1,2,2]);W(blue,.38,[5,13,-2],[4,7,1],[2,4,2]);
    W(blue,.73,[2*s,41,6],[3,38,4],[8,40,2],[11,44,1]);
    W(red,.48,[2*s,44,2],[6,44,1],[10,45,1],[11,48,1]);
    W(blue,.47,[-3*s,65,-4],[4,65,-3],[9,64,-5]);W(red,.5,[-1*s,63,-4],[4,63,-3],[9,63,-5]);
    for(let j of LR){
     W(red,.29,[24,59,1],[27+j,68,1],[31+j,85,4],[32+j*1.5,94,5]);
     W(red,.33,[9,129,-1],[12.2+j*1.56,144,0],[12.5+j*1.17,171,.2],[13+j*2,177,11])
    }
   }
  }
  if(key==='respiratory'){
   bulb('#da8472',0,13,6.22,2.81,1.8,3.41);wire('#da8472',1.28,[0,13,6],[0,14,.37],[0,18,1],[0,22,3]);
   bulb('#e4bd9d',0,21,3,2.06,2.2,1.97);
   for(let s of LR){
    wire('#e2c6a7',.91,[0,36,1.1],[3*s,38,4.2],[6*s,39,7]);
    bulb('#d88575',s*7,55.83,0,8.22,1.84,8.6,s*-.11);
    for(let i=0;i<4;i++)wire('#fad6bf',.32,[6*s,39,7],[s*(8+i),41+i*1.4,7.5],[s*(7.3+i*1.27),48+i,6])
   }
  }
  if(key==='digestive'){
   bulb('#dd7561',0,17,7,2.66,1.03,3.4);
   wire('#e1a47e',.97,[0,17,7],[0,18,0],[0,24,-1]);
   wire('#98aa55',.28,[-6,64,5],[-3,65,3],[-2,68,2]);
   wire('#ffcd89',.22,[8,63,1],[2,65,1],[-3,67,1]);
   wire(pink,.46,[-9,83,5],[-8.8,85,4.8],[-7,87,4])
  }
  if(key==='urinary'){
   wire(red,.77,[0,55,-4],[0,64,-4],[0,78,-4]);wire(blue,.85,[-2,55,-4],[-2,66,-4],[-2,78,-4])
  }
  if(key==='endocrine'){
   bulb('#fdba58',0,10,0,1.78,1.22,1.35);bulb('#ff826d',0,12,1,1.37,.84,.94);bulb('#d5adf2',0,8,-4,.91,.83,.72);
   for(let s of LR){
    for(let y of [23.11,26.2])bulb('#f6d99e',2*s,y,1.83,.53,.8,.64);
    bulb('#e28e4e',8*s,57.62-s,-5,2.63,1.91,2.1,-.44*s);
    bulb('#ed9868',5.4*s,85,0,1.87,1.29,1.36)
   }
   for(let i=0;i<14;i++)bulb('#ffedaf',-3+i*.89,66-i*.23+sin(i*4),.61,.48,.44,.44)
  }
  if(key==='lymphatic'){
   wire(ly,.57,[-1,66,-5],[0,53,-6],[1,48,-4],[3,34,-1],[6,30,0]);bulb(ly,-1,66,-5,1.11,2.73,1);
   bulb('#99506e',12.4,58,-3,2.72,5.64,2.46,-.37);
   for(let s of LR){
    bulb('#f4ab94',s*1.36,35,4,1.61,3.84,1.32,-s*.13);
    bulb('#de8d9b',s*1.87,17,3,.76,1.28,1);
    const branch=(...pts)=>tube('#8cc690',.31,pts.map(([x,y,z])=>[x*s,y,z]));
    branch([4,16,1],[4,23,0],[6,30,0],[16,39,0],[24,60,1],[29,78,3],[32,94,5]);
    branch([16,39,0],[12,50,1],[9,62,1],[9,76,1]);
    branch([-s,66,-5],[4,82,-1],[7,94,2],[10,129,-3],[12,146,-2],[13,173,0]);
    branch([-s,66,-5],[6,72,2],[8,78,2]);
    for(let [x,y,z] of [[4,24,1],[16,39,1],[7,94,2],[10,129,-3],[5,78,1],[9,58,1]])
     for(let i=0;i<6;i++)bulb(ly,s*(x+1.43*sin(i*2)),y-2.74+i*1.1,z+cos(i),.74,1.14,.83,s*.47)
   }
  }
  if(key==='female'){
   loft('#c76662',[[80,0,.04,.04],[81,0,3.8,2.16],[84,0,4.18,2.8],[87.5,0,2.13,1.8],[90,0,1.38,1.26],[92,0,1.27,1.1]]);
   loft('#f4b1a0',[[82,0,2.99,.22,2.42],[84,0,1.66,.25,2.76],[87,0,.47,.23,2.13],[90,0,.24,.16,1.21]]);
   wire('#b9565f',1.62,[0,91,-.14],[0,94,.63],[0,98,1.51]);
   for(let s of LR){
    bulb('#f9b789',s*8,84,.12,1.85,1.14,1.18,s*.31);
    wire('#d57d73',.49,[s*3,82,1],[s*5.6,80,.64],[s*8.14,79.82,.72],[s*9.43,82,.38]);
    for(let i=0;i<5;i++)wire('#e88c76',.14,[s*9,81.24,.44],[s*(8.47+.48*i),82.2,.39],[s*(7.41+.74*i),83.16,.65])
   }
  }
  if(key==='male'){
   bulb('#cc815c',0,93,-.24,2.79,2.19,1.96);wire('#efd196',.62,[0,90,1],[0,94,1.33],[0,99,2],[0,102,4]);
   for(let s of LR){
    bulb('#f1b47f',s*4,106,.11,2.12,3.17,1.87,.16*s);
    wire('#cf7962',.61,[s*4.3,103,.7],[s*5.86,104,.31],[s*6.02,106,.3],[s*5,108,.11]);
    wire('#edb48a',.39,[s*5,108,.11],[s*7.7,102,-.17],[s*8,95,0],[s*7,86,-1],[s*3.7,84,-2],[s*1.3,89.65,-.5],[0,93,1.24]);
    for(let i=0;i<7;i++)bulb('#d68572',s*(4.5-.38*i),86+.74*i,-1,.85,.77,.96)
   }
  }
  if(key==='skinblock'){
   function slab(c,y,h){const g=new T.BoxGeometry(24,h,10),m=add(g,c,.96);m.position.copy(v(0,y,0))}
   slab('#efb08b',49,2);slab('#f5c295',48,.56);
   const support=add(new T.BoxGeometry(24,16,4),'#b55749');support.position.copy(v(0,57.6,-3));
   for(let i=0;i<12;i++)for(let j=0;j<3;j++)bulb('#ecb25e',i*2-11,66.7+j*1.63,j%2?2:1,1.35,1.41,2.86);
   wire('#8b4936',1.34,[-6,49,1],[-5,54,1],[-3,61,1]);wire('#40261f',.34,[-8,43,1],[-6,49,1],[-3,61,1]);
   bulb('#a35447',-3,61,1,1.55,1.84,1.72);
   for(let k=0;k<6;k++)bulb('#ffa95d',-6+sin(k),54+cos(k),2,.87,.91,1);
   tube('#ffe4b9',.39,Array.from({length:65},(_,k)=>[6+sin(k*.52)*(k<30?.33:1.94),k<30?47.87+k*.39:61+cos(k*.52)*1.99,1.25+.027*k]));
   for(let s of LR){
    const c=s===1?red:blue;
    wire(c,.42,[-11,64+s*.68,2],[0,64+s*.68,3],[11,64+s*.68,2]);
    for(let x of [-9,0,10])wire(c,.2,[x,64,2],[x+s,59,2],[x+.48*s,52,2],[x,51,2])
   }
   wire(nerve,.2,[-1,68,2],[1,64,3],[2,58,2],[2.3,52,3])
  }
 }

 let width=0,height=0,yaw=0,pitch=0,mode='torso',zoom=1,spin=false,show=true,bones=true,frame=0,prev=0,drag=null,disposed=false;
 const ids=organs.map(o=>o.id),lineBox=stage.querySelector('svg.lines'),btns=[...stage.querySelectorAll('[data-organ]')],spinBtn=$('hSpin');
 const targets=parts.filter(o=>ids.includes(o.userData.owner));
 const raycaster=new T.Raycaster(),pointer=new T.Vector2();
 function proj(p){const a=p.clone().applyMatrix4(root.matrixWorld).project(camera);return [(a.x+1)*width/2,(1-a.y)*height/2]}
 function fallback(){
  const trace=(a,b,c)=>(b[0]-a[0])*(c[1]-a[1])-(b[1]-a[1])*(c[0]-a[0]);
  function chain(p){let h=[];for(const x of p){while(h.length>1&&trace(h[h.length-2],h[h.length-1],x)<=0)h.pop();h.push(x)}return h}
  ctx.clearRect(0,0,width,height);
  const shapes=[];
  for(const p of parts.filter(a=>a.visible)){
   const points=p.geometry.attributes.position,s=[],m=new T.Matrix4().multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse).multiply(p.matrixWorld);
   const tube=p.geometry.type==='TubeGeometry';
   if(tube){
    const {path,radius,tubularSegments}=p.geometry.parameters;
    let prev;
    for(let j=0;j<=tubularSegments;j++){
     const a=path.getPointAt(j/tubularSegments).applyMatrix4(m),q=[(a.x+1)*width*.5,(1-a.y)*height*.5,a.z];
     if(prev)shapes.push({p,z:(q[2]+prev[2])/2,stroke:Math.max(1,2*radius*height/(camera.top-camera.bottom)),h:[prev,q]});
     prev=q
    }
    continue
   }
   let z=0;
   for(let i=0;i<points.count;i+=Math.max(1,Math.floor(points.count/390))){
    vec.fromBufferAttribute(points,i).applyMatrix4(m);s.push([(vec.x+1)*width*.5,(1-vec.y)*height*.5]);z+=vec.z
   }
   s.sort((a,b)=>a[0]-b[0]);const h=chain(s).concat(chain(s.reverse()));
   const x=h.map(q=>q[0]),y=h.map(q=>q[1]),l=Math.min(...x),t=Math.min(...y),w=Math.max(...x)-l,d=Math.max(...y)-t;
   shapes.push({p,z:z/s.length,h,l,t,w,d})
  }
  shapes.sort((a,b)=>b.z-a.z);ctx.lineCap='round';
  for(const {p,h,l,t,w,d,stroke} of shapes){
   const sk=p.userData.owner==='skin',c=p.userData.col;
   ctx.beginPath();for(const [x,y] of h)ctx.lineTo(x,y);
   if(stroke){
    ctx.globalAlpha=p.material.opacity**2;ctx.strokeStyle=c;ctx.lineWidth=stroke;ctx.stroke();continue
   }
   ctx.closePath();
   let g=ctx.createRadialGradient(l+w*.33,t+d*.27,0,l+w*.42,t+d*.46,Math.max(1,Math.max(w,d)*.69));
   g.addColorStop(0,sk?'#1b5767':new T.Color(c).lerp(new T.Color(0xffffff),.22).getStyle());
   g.addColorStop(.38,c);g.addColorStop(1,sk?'#a2eee9':new T.Color(c).multiplyScalar(.28).getStyle());
   ctx.globalAlpha=sk?.135:p.material.opacity;ctx.fillStyle=g;ctx.fill();
   if(sk){ctx.globalAlpha=.53;ctx.strokeStyle=c;ctx.lineWidth=1;ctx.stroke()}
  }ctx.globalAlpha=1
 }
 function draw(){
  if(disposed||!width)return;
  const solo=mode==='solo';if(solo)makeStudy(ids[selected]);const focus=solo?v(0,0,0):v(0,mode==='torso'?51:90,0);
  let tall=(solo?(show?21:19):mode==='torso'?118:199)/zoom;
  if(solo)tall=Math.max(tall,(show?(width<455?27:26):19)/zoom*height/width);
  const config=spec?.state;
  if(config){
   for(const group of [...config.base,...config.ghost])extend25(group);
   focus.copy(v(config.x||0,config.centre,config.z||0));
   tall=Math.max(config.span,config.span*(config.span>160?.59:config.span>92?.85:1.14)*height/width)/zoom
  }
  const wide=tall*width/height;
  Object.assign(camera,{left:-wide/2,right:wide/2,top:tall/2,bottom:-tall/2});
  camera.updateProjectionMatrix();camera.updateMatrixWorld();
  root.rotation.set(pitch,yaw,0,'YXZ');root.position.copy(focus).applyQuaternion(root.quaternion).negate();
  for(let o of parts){
   const id=o.userData.owner,sel=id===ids[selected];
   if(config){
    const keep=config.base.includes(id),extra=!keep&&config.ghost.includes(id),skin=id==='skin';
    o.visible=skin?config.context:keep||extra;
    if(o.visible&&!skin){
     let m=o.material;
     if(m.userData.original===undefined)m.userData.original=m.opacity;
     let op=extra?config.opacity:id==='frame'?.96:m.userData.original;
     if(config.fade&&keep&&!config.lit.includes(id))op*=.43;
     if(m.transparent!==(op<1)){m.transparent=op<1;m.needsUpdate=true}
     if(m.emissive)m.emissive.set(config.lit?.includes(id)?0x4d2412:0);
     m.depthWrite=op===1;m.opacity=op;o.renderOrder=extra?2:op<1?1:0;
     if(id==='frame')m.color.set('#ecd7ae')
    }
    continue
   }
   o.visible=solo?id==='focus-'+ids[selected]:!id.startsWith('focus-')&&(bones||id!=='frame');
   if(o.material.emissive)o.material.emissive.set(sel?0x411e0b:0x000000)
  }
  root.updateMatrixWorld();
  if(gl)gl.render(scene,camera);else fallback();
  let markup='';
  const slim=width<530;
  btns.forEach((btn,i)=>{
   const o=organs[i],[x,y]=proj(v(...o.point)),left=o.side<0,now=i===selected;
   btn.setAttribute('aria-pressed',String(now));
   btn.hidden=solo||!show||y<6||y>height-6||x<2||x>width-2;
   if(btn.hidden)return;
   const dy=(height-74)*o.row+37,pad=slim?7:Math.max(20,width*.072);
   btn.style.top=dy+'px';btn.style[left?'left':'right']=pad+'px';
   const ex=left?pad+btn.offsetWidth:width-pad-btn.offsetWidth;
   markup+=`<g class="${now?'hot':''}"><path d="M${x} ${y} L${ex+(left?1:-1)*Math.min(23,Math.abs(x-ex)*.36)} ${dy} H${ex}"/><circle cx="${x}" cy="${y}" r="${now?4:2.65}"/></g>`
  });
  lineBox.innerHTML=spec?spec.paint(pt=>proj(v(...pt)),width,height,show):markup+drawLandmarks(solo);
  spec?.after?.();$('hBearing').textContent=cos(yaw)>.8?'Anterior':cos(yaw)<-.8?'Posterior':sin(yaw)>0?'Right side':'Left side';
  $('hFlip').textContent=cos(yaw)>0?'Back':'Front';$('hMinus').disabled=zoom<=.7;$('hPlus').disabled=zoom>=1.8;
 }
 function resize(){width=stage.clientWidth;height=stage.clientHeight;if(!width)return;
  let dpi=Math.min(2,devicePixelRatio||1);
  if(gl){gl.setPixelRatio(dpi);gl.setSize(width,height,false)}
  else{canvas.width=width*dpi;canvas.height=height*dpi;ctx.scale(dpi,dpi)}
  draw()
 }
 function tick(t){if(!spin||disposed)return;if(!document.hidden){yaw+=Math.min(50,t-prev)*.00055;draw()}prev=t;frame=requestAnimationFrame(tick)}
 function play(s){spin=s;spinBtn.setAttribute('aria-pressed',String(s));spinBtn.textContent=s?'Pause':'Rotate';cancelAnimationFrame(frame);if(s){prev=performance.now();frame=requestAnimationFrame(tick)}}
 const changeZoom=f=>{zoom=Math.min(1.8,Math.max(.7,zoom*f));draw()};
 spinBtn.onclick=()=>play(!spin);
 $('hFlip').onclick=()=>{play(false);pitch=0;yaw=cos(yaw)>0?Math.PI:0;draw()};
 $('hPlus').onclick=()=>changeZoom(1.18);$('hMinus').onclick=()=>changeZoom(1/1.18);
 $('hLabels').onclick=ev=>{show=!show;ev.currentTarget.setAttribute('aria-pressed',String(show));draw()};
 $('hFrame').onclick=ev=>{bones=!bones;ev.currentTarget.setAttribute('aria-pressed',String(bones));draw()};
 function setMode(m){
  const changed=m!==mode;mode=m;zoom=1;pitch=0;yaw=0;play(false);
  if(changed&&mode==='solo'){show=true;$('hLabels').setAttribute('aria-pressed','true')}
  stage.querySelectorAll('[data-mode]').forEach(b=>b.setAttribute('aria-pressed',String(mode===b.dataset.mode)));
  $('hFrame').hidden=!!spec||m==='solo';$('hFlip').hidden=!spec&&m!=='solo';draw();if(changed)onMode(m==='solo')
 }
 stage.querySelectorAll('[data-mode]').forEach(b=>b.onclick=()=>setMode(b.dataset.mode));
 $('hReset').onclick=()=>setMode(mode);
 btns.forEach((b,i)=>b.onclick=()=>onPick(i));
 function turn(e){if(!drag||drag.id!==e.pointerId)return;
  let dx=e.clientX-drag.x,dy=e.clientY-drag.y;
  if(Math.abs(dx)+Math.abs(dy)>4)drag.moved=true;
  if(drag.moved){yaw=drag.yaw+dx*.012;pitch=Math.max(-1.35,Math.min(1.35,drag.pitch+dy*.008));draw()}
 }
 canvas.onpointerdown=e=>{play(false);canvas.setPointerCapture(e.pointerId);drag={id:e.pointerId,x:e.clientX,y:e.clientY,yaw,pitch}};
 canvas.onpointermove=turn;canvas.onpointercancel=()=>drag=null;
 canvas.onpointerup=e=>{
  if(!drag||e.pointerId!==drag.id)return;
  if(!drag.moved&&mode!=='solo'){
   const r=canvas.getBoundingClientRect();
   if(spec){spec.hit?.(pt=>proj(v(...pt)),e.clientX-r.left,e.clientY-r.top);drag=null;return}
   pointer.set(2*(e.clientX-r.left)/width-1,1-2*(e.clientY-r.top)/height);
   raycaster.setFromCamera(pointer,camera);
   const hit=raycaster.intersectObjects(targets,false)[0];if(hit)onPick(ids.indexOf(hit.object.userData.owner))
  }drag=null
 };
 canvas.onkeydown=e=>{if(!['ArrowLeft','ArrowRight','ArrowUp','ArrowDown','Home','+','-'].includes(e.key))return;
  e.preventDefault();play(false);
  if(e.key==='Home')return setMode(mode);
  if(e.key==='+'||e.key==='-')return changeZoom(e.key==='+'?1.15:1/1.15);
  yaw+=e.key==='ArrowLeft'?-.22:e.key==='ArrowRight'?.22:0;
  pitch=Math.max(-1.35,Math.min(1.35,pitch+(e.key==='ArrowUp'?-.12:e.key==='ArrowDown'?.12:0)));draw()
 };
 const ro=new ResizeObserver(resize);ro.observe(stage);resize();setMode('torso');
 return {redraw:draw,reset(){setMode(mode)},mode:setMode,highlight(k){
   if(mode==='solo'&&['Optic nerve','Occipital lobe','Cerebellum','Parietal lobe'].includes(organs[selected].parts[k][0])){play(false);yaw=Math.PI;pitch=0}
   else if(mode==='solo'&&['eyes','brain'].includes(ids[selected])&&cos(yaw)<0){play(false);yaw=0;pitch=0}
   land=k;draw()
  },pick(i){land=0;selected=i;if(mode==='solo'){pitch=yaw=0;zoom=1;play(false)}draw()},dispose(){disposed=true;cancelAnimationFrame(frame);ro.disconnect();parts.forEach(p=>p.geometry.dispose());Object.values(materials).forEach(a=>a.dispose());glass.dispose();gl?.dispose()}}
}

