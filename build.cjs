const fs=require('node:fs'),z=require('node:zlib'),vm=require('node:vm')
const read=f=>fs.readFileSync(f,'utf8')
const js=f=>read(f+'.js')
const priv='private-build/'
for(const d of ['public',priv]) fs.mkdirSync(d,{recursive:true})
for(const f of ['index.html','login.js','studio.css','motion.css','fonts','three.min.js','hap-decoder.js','SOURCE_CREDITS.txt'])
 fs.cpSync(f,'public/'+f,{recursive:true})
fs.writeFileSync('public/studio.css',read('studio.css').replaceAll('url(herbarium-','url(/api/hub?action=asset&name=herbarium-'))
const write=(name,data)=>fs.writeFileSync(priv+name,data)
const gzip=(name,data)=>write(name+'.gz',z.gzipSync(data))
fs.cpSync('assets',priv+'assets',{recursive:true})
for(const name of fs.readdirSync('.')){
 if(/^herbarium-.\.png$/.test(name))fs.copyFileSync(name,priv+name)
 if(/^hap-(male|female|regions|tones)\.js$/.test(name))gzip(name,read(name))
}
// Only trusted repository data is evaluated at build time.
const src=['content','supplement','additional-subjects','revision-data','topics','pyq-data','compound-data','profile-data','class-data'].map(js).join('\n')
const data=vm.runInNewContext(src+'\nconst C=Object.fromEntries(CHAPTERS.map(c=>[c.id,c]));\n'+read('papers.cjs')+
 '\n;({UNITS,CHAPTERS,ASSETS,REVISION16,GPAT_MAP,PYQ_ART,EXAMS,COMPOUNDS,DAILY_ORDER,DRUG_NOTES,PHARMA})')
data.CHAPTERS.find(c=>c.id==='v11_awareness').quiz=require('./sample.cjs')
const free=require('./free.cjs')
for(const paid of [false,true]){
 const d=structuredClone(data),keys={},tier=paid?'paid':'free'
 const {EXAMS,CHAPTERS,GPAT_MAP:g}=d
 const assets=new Set()
 const extra=d.FREE_QUESTIONS=[],weights=d.PAPER_SUBJECTS={}
 const linked=new Set()
 if(!paid){
  d.COMPOUNDS=d.COMPOUNDS.filter(m=>free.compounds.includes(m.name))
  if(d.COMPOUNDS.length!==free.compounds.length)throw Error('Unknown free compound')
  for(const m of d.COMPOUNDS)for(const [k,i] of d.DRUG_NOTES[m.cid].qs)linked.add(k+':'+i)
 }
 function protect(q,id){
  const chapter=!!q.o
  const choices=chapter?Object.keys(q.o):q.options.map((_,i)=>i)
  const feedback={}
  for(const field of ['a','answer','printed','learnLink','tip','explanation','ref','refTitle','noteType','oid','reviewV18']){
   if(Object.hasOwn(q,field)){feedback[field]=q[field];delete q[field]}
  }
  if(q.visual!=null)assets.add(d.ASSETS[q.visual])
  keys[id]={choices,feedback}
  q.qid=id;q.scored=choices.includes(chapter?feedback.a:feedback.answer)
  q.hasNote=!!feedback.explanation
 }
 for(const [k,x] of Object.entries(EXAMS)){
  x.questions.forEach((q,i)=>{
   const id=k+':'+i
   if(g.fix[id]){
    const [letter,printed,explanation,learnLink]=g.fix[id]
    Object.assign(q,{printed,corrected:true,explanation,learnLink,answer:'ABCDE'.indexOf(letter)})
   }
   if(['pyq2021','pyq2022'].includes(k)){
    q.oid=g.nta[q.refLabel.split(' ').pop()];q.ntaMatch=!!q.oid
   }
   if(paid||k===free.paper)return protect(q,id)
   // Locked papers supply explained questions to the daily challenge and the free drug profiles.
   const scored=q.options[q.answer]!==undefined
   if(g.papers[k]&&+x.title.match(/20\d\d/)[0]<free.dailyBefore&&(linked.has(id)||scored&&q.explanation&&!q.corrected)){
    const daily=!!(scored&&q.explanation&&!q.corrected)
    protect(q,id)
    extra.push({k,i,t:g.papers[k][i],daily,q})
   }
  })
  if(paid)continue
  // The free analyser needs only the subject of each question and whether it is scored.
  if(g.papers[k])weights[k]=x.questions.map((q,i)=>2*g.topics[g.papers[k][i]][0]+(q.scored??q.options[q.answer]!==undefined?1:0))
  if(k===free.paper)continue
  EXAMS[k]={title:x.title,minutes:x.minutes,group:x.group,shift:x.shift,source:x.source,links:x.links,locked:true,count:x.questions.length,questions:[]}
  delete g.papers[k]
 }
 delete g.fix;delete g.nta
 for(const [i,c] of CHAPTERS.entries()){
  if(EXAMS[c.id]){
   CHAPTERS[i]={id:c.id,unit:c.unit,title:c.title,html:'',words:0};continue
  }
  if(!paid){
   const {id,title,unit,words,quiz}=c
   if(!free.chapters.includes(id))CHAPTERS[i]={id,title,unit,words,questions:quiz?.length||0,html:'',quiz:[]}
   else for(const [,n] of c.html.matchAll(/data-asset="(\d+)"/g))assets.add(d.ASSETS[n])
  }
 }
 if(!paid){
  d.REVISION16={chapters:[],refs:{}}
  for(const c of data.REVISION16.chapters){
   d.UNITS.find(u=>u.id===c.unit).chapters.push(c.id)
   CHAPTERS.push({id:c.id,unit:c.unit,title:c.title,words:c.words||0,questions:c.quiz?.length||0,html:'',quiz:[]})
  }
  const cids=new Set(d.COMPOUNDS.map(m=>m.cid)),pick=o=>Object.fromEntries(Object.entries(o).filter(([k])=>cids.has(+k)))
  const available=new Set(extra.map(r=>r.q.qid)),P=d.PHARMA
  d.DAILY_ORDER=d.DAILY_ORDER.filter(id=>cids.has(id))
  d.DRUG_NOTES=pick(d.DRUG_NOTES);P.compoundMoA=pick(P.compoundMoA)
  for(const [cid,n] of Object.entries(d.DRUG_NOTES)){
   n.qs=n.qs.filter(([k,i])=>k===free.paper||available.has(k+':'+i))
   n.related=n.related.filter(([id])=>cids.has(id))
   const c=P.items[P.compoundMoA[cid].classId]
   if(!n.effects&&c)n.classEffects=[c.common.replace(/\.?$/,'.'),c.alert].join(' ')
  }
  P.cats=P.cats.map((c,i)=>free.classes.includes(i)?c:{title:c.title,topics:c.topics.map(t=>({name:t.name,ids:[]})),ids:[],count:c.ids.length})
  // A class can be listed under more than one category.
  const open=new Set(P.cats.flatMap(c=>c.ids))
  P.items=P.items.map(o=>open.has(o.id)?o:{id:o.id,title:o.title,group:o.group,topic:o.topic,drugs:[],steps:[],text:'',common:'',alert:'',brief:'',sources:[],locked:true})
  const paper=JSON.stringify([EXAMS[free.paper],extra])
  d.PYQ_ART=Object.fromEntries(Object.entries(d.PYQ_ART).filter(([k])=>paper.includes('⟪'+k+'⟫')))
 }
 for(const c of [...CHAPTERS,...d.REVISION16.chapters])
  c.quiz?.forEach((q,i)=>protect(q,'chapter:'+c.id+':'+i))
 if(!paid){
  d.ASSETS=d.ASSETS.map(a=>assets.has(a)?a:'')
  write('free-assets.json',JSON.stringify([...assets]))
 }

 const {explore,practical}=require('./lab-build.cjs')[tier](d,keys,js('interactive'),js('practical'))
 write(tier+'.json',JSON.stringify(keys))
 const assetURL='/api/hub?action=asset&name='
 d.ASSETS=d.ASSETS.map(a=>a?assetURL+a:a)
 for(const c of CHAPTERS)if(c.html)c.html=c.html.replaceAll('src="assets/','src="'+assetURL+'assets/')
 const declarations=Object.entries(d).map(([k,v])=>'const '+k+'='+JSON.stringify(v)+';')
 const parts=['"use strict";','const PAID='+paid+';','const FREE='+JSON.stringify({paper:free.paper,chapters:free.chapters,classes:free.classes,classCards:data.PHARMA.items.length,compounds:data.COMPOUNDS.length})+';',js('access'),...declarations,js('motion'),js('molecules'),
  ...(paid?['atlas','classroom','anatomy']:['atlas','classroom']).map(js),js('workspace'),js('revision'),js('daily'),js('study'),practical,explore.replaceAll(".src='hap-'",".src='"+assetURL+"hap-'").replaceAll(".js?v=27'",".js'"),js('app')]
 const bundle=parts.join('\n;\n').replaceAll('localStorage.','userStorage.')
 new vm.Script(bundle)
 gzip(tier+'.js',bundle)
 console.log(tier,Object.keys(keys).length,fs.statSync(priv+tier+'.js.gz').size)
}

