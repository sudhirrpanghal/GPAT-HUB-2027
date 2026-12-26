const EXAMS={};
function fromChapter(id){const c=C[id];return c.quiz.map(q=>({n:q.n,text:q.q,options:Object.values(q.o),labels:Object.keys(q.o),answer:Object.keys(q.o).indexOf(q.a),explanation:q.explanation||'',ref:q.ref||'',refTitle:q.refTitle||'',visual:q.visual,section:'Mixed subjects',sourcePage:q.sourcePage}));}
for(const id of ['c45','c46','c47','c40','c41','c42','c43','c44','c49','c50','c51','c52','c53','c34','c35','c36','c37','c38']){const c=C[id],mock=id.startsWith('c4')&&Number(id.slice(1))>=49||['c50','c51','c52','c53'].includes(id),niper=['c34','c35','c36','c37','c38'].includes(id);EXAMS[id]={title:c.title,group:niper?'NIPER practice':mock?'GPAT mock tests':Number(id.slice(1))<=44?'Other competitive examinations':'GPAT previous-year papers',source:'Study archive',questions:fromChapter(id),minutes:180,missing:Math.max(0,(c.keyCount||c.quiz.length)-c.quiz.length),chapter:id};}
Object.assign(EXAMS,SUPPLEMENT_EXAMS);
for(const [k,x] of Object.entries(EXAMS)){
 if(x.group==='GPAT previous-year papers') x.group='GPAT papers and practice sets';
 if(['c49','c50','c51','c52','c53'].includes(k)) {x.group='GPAT model papers · Series A'; x.title='GPAT Model Paper '+['I','II','III','IV','V'][Number(k.slice(1))-49]+' · Series A';}
 if(/^piy_m[1-6]$/.test(k)) x.group='GPAT model papers · Series B';
 if(k==='piy_niper2010') x.group='NIPER previous-year papers';
 else if(x.group==='NIPER practice') {x.group='NIPER model papers';}
 if(/^piy_gate\d{4}$/.test(k)) x.group='GATE Pharmacy papers';
}
const pyqGroup='GPAT previous-year papers';
for(const [k,x] of Object.entries(EXAMS)){
 if(x.group!=='GPAT papers and practice sets')continue;
 const year=x.title.match(/\b20\d\d\b/)[0],shift=Number(k.match(/S([12])/)?.[1]||0);
 x.group=pyqGroup;
 x.shift=shift;
 x.title='GPAT '+year+(shift?' · Shift '+shift:'');
 if(['c45','c46','c47'].includes(k)) x.source='Study archive';
}
Object.assign(EXAMS,PAST_PAPERS);
for(const [pos,[explanation,noteType]] of Object.entries(REVIEW_NOTES)){
 const [id,index]=pos.split(':');
 const q=EXAMS[id]?.questions[Number(index)];
 if(q&&!q.explanation)Object.assign(q,{explanation,noteType});
}
