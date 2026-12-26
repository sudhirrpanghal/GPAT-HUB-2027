const vm=require('node:vm')
const {randomInt}=require('node:crypto')
function shuffle(values){
 const a=Array.from(values)
 for(let i=a.length-1;i>0;i--){
  const j=randomInt(i+1)
  ;[a[i],a[j]]=[a[j],a[i]]
 }
 return a
}
function cards(d,keys){
 const labs=d.LABS={}
 function card(qid,q,right,pool,explanation,art,extra={}){
  const options=shuffle([right,...shuffle([...new Set(pool)].filter(x=>x!==right)).slice(0,3)])
  keys[qid]={choices:options.map((_,i)=>i),feedback:{answer:options.indexOf(right),explanation,...extra}}
  return {qid,q,options,art}
 }
 const add=(k,list)=>labs[k]=list.map((row,i)=>card('lab:'+k+':'+i,...row))
 add('receptors',require('./receptors.cjs'))
 const {items,cats}=d.PHARMA
 d.CLASS_QUIZ=items.map((o,i)=>{
  if(o.locked)return null
  const own=cats[o.group].ids.length?cats[o.group]:cats.find(c=>c.ids.includes(i))
  const others=own.ids.filter(j=>j!==i&&!items[j].drugs.some(n=>o.drugs.includes(n))&&items[j].steps[0]!==o.steps[0])
  return card('class:'+i,o.brief,o.title,others.map(j=>items[j].title),'',null,{classId:i})
 })
 return {labs,card,add}
}
// Return the source between two markers. Fail the build if a marker moves.
function cut(source,from,to){
 const start=from?source.indexOf(from):0,end=to?source.indexOf(to,start):source.length
 if(start<0||end<0)throw Error('Missing marker '+(start<0?from:to))
 return source.slice(start,end)
}
// The free tier keeps the receptor simulator and the calculators. Other labs stay out of its bundle.
exports.free=function(d,keys,explore,practical){
 cards(d,keys)
 return {
  explore:cut(explore,'',' const organs=[')+cut(explore,' function receptor(id){',' const pairs=[')+
   " function open(k,sub){receptor(sub)}\n"+
   " function index(add){add(9,'Receptor occupancy','Agonist and antagonist competition','explore/receptors/block','binding affinity dissociation efficacy partial agonist')}\n"+
   ' return {home,open,cleanup,index,nav,journeyFor(){}}\n})();',
  practical:cut(practical,'',' const expts=[')+' const expts=[];function lab(){}\n'+cut(practical,' let release=null;')
 }
}
// Compile recall cards from the same models and text used by the study views.
exports.paid=function(d,keys,explore,practical){
 const prefix=explore.split('const HAP=')[0]
 const {organs,pairs,plants,plate,layers,trips,experiments,HAP_DATA:h}=vm.runInNewContext(
  prefix+'return {organs,pairs,plants,plate,layers,trips,experiments,HAP_DATA}})();Explore',d)
 const {labs,card,add}=cards(d,keys)
 add('body',organs.flatMap(o=>[['Which organ is the focus of this action of '+o.drug+'? '+o.action,o.name,organs.map(a=>a.name),o.name+' · '+o.target+'. '+o.effect],
  ...o.parts.map(([name,xyz,why])=>[o.name+' · Which structure matches this description? '+why,name,o.parts.map(a=>a[0]),name+' · '+why])]))
 add('chemistry',pairs.map(p=>[p[12],p[3],pairs.map(a=>a[3]),p[10]]))
 add('plants',plants.map(o=>['Which specimen matches this illustration and clue? '+o.look,o.name,plants.map(p=>p.name),o.latin+' · '+o.family+'. '+o.act+'. '+(o.cue||o.look),plate(o,true)]))
 for(const l of layers)add('layers-'+l.id,l.parts.map(a=>[a.detail+' Which structure is described?',a.name,l.parts.map(p=>p.name),a.name+' · '+a.detail]))
 for(const t of trips){
  add('journey-'+t.id,t.questions.map(([i,q,right,...wrong])=>[q,right,wrong,t.steps[i].body]))
  delete t.questions
 }
 add('physlab',experiments.map(r=>[r.short+' · '+r.question,r.options[0],r.options,r.why]))
 for(const r of experiments){delete r.options;delete r.question;delete r.why}
 labs.hap10=[]
 for(const l of h.lessons){
  const right=l.options[0]
  const why=[l.base,l.detail,l.link].find(x=>x.toLowerCase().includes(right.toLowerCase()))||l.detail
  const item=card('lab:hap:'+l.id,l.q,right,l.options,right+'. '+why)
  Object.assign(l,item)
  ;(labs['hap'+l.unit]??=[]).push(item)
  labs.hap10.push(item)
 }
 h.practicals.forEach((p,i)=>{
  p.qid='lab:station:'+i
  keys[p.qid]={choices:[0],feedback:{solution:p.answer,explanation:p.explain}}
  delete p.answer;delete p.explain
 })
 for(const [name,value] of Object.entries({trips,experiments,HAP_DATA:h})){
  const pattern=new RegExp('const '+name+'=.*')
  if(!pattern.test(explore))throw Error('Missing data '+name)
  explore=explore.replace(pattern,()=> 'const '+name+'='+JSON.stringify(value)+';')
 }
 let n=0
 practical=practical.replace(/quiz:(\[.*\])}/g,(_,literal)=>{
  const [q,choices,answer,explanation]=vm.runInNewContext(literal)
  const qid='lab:experiment:'+n++
  keys[qid]={choices:choices.map((_,i)=>i),feedback:{answer,explanation}}
  return 'qid:'+JSON.stringify(qid)+',quiz:'+JSON.stringify([q,choices])+'}'
 })
 if(n!==4)throw Error('Unexpected practical quiz count')
 return {explore,practical}
}
