// Expected calibration error against hand-computed values (the practice item with equal-mass bins and the worked
// example with equal-width bins), against an independent bin-by-bin recount on the seeded predictions, and the
// temperature facts: dividing by T keeps every predicted class, and the logits' true sharpness calibrates them.
import test from 'node:test';
import assert from 'node:assert/strict';
import {sample,predictions,bins,ece,accuracy,meanConfidence,nll,bestTemperature,softmax,SHARP} from '../site/lessons/uncertainty-reliability-model.mjs';

const close=(a,b,tol=1e-12)=>assert.ok(Math.abs(a-b)<=tol,`${a} vs ${b}`);
const rows=(conf,right,wrong)=>[...Array(right).fill({conf,correct:true}),...Array(wrong).fill({conf,correct:false})];

test('practice: two equal bins, confidence 0.9 with accuracy 0.8 and 0.6 with 0.6, give ECE 0.05',()=>{
 const preds=[...rows(0.9,8,2),...rows(0.6,6,4)];
 close(ece(preds,2,'mass'),0.05,1e-12);
 close(ece(preds,10,'width'),0.05,1e-12);
 close(0.5*Math.abs(0.8-0.9)+0.5*Math.abs(0.6-0.6),0.05,1e-12);
});
test('worked example: eight predictions in ten equal-width bins give ECE 0.175',()=>{
 const preds=[...rows(0.95,3,1),...rows(0.75,2,0),...rows(0.55,1,1)];
 // By hand: (4/8)·|0.75 − 0.95| + (2/8)·|1 − 0.75| + (2/8)·|0.5 − 0.55| = 0.1 + 0.0625 + 0.0125.
 close(ece(preds,10,'width'),0.175,1e-12);
 const b=bins(preds,10,'width').filter(x=>x.count);
 assert.deepEqual(b.map(x=>[x.lo,x.hi,x.count]),[[0.5,0.6,2],[0.7,0.8,2],[0.9,1,4]]);
 // Equal-mass with two bins: the lower four (0.55, 0.55, 0.75, 0.75) and the upper four (0.95 × 4).
 close(ece(preds,2,'mass'),0.5*Math.abs(0.75-0.65)+0.5*Math.abs(0.75-0.95),1e-12);
 close(ece(preds,2,'mass'),0.15,1e-12);
 // Temperature: logits (2, 0, −1) at T = 1 and T = 2.
 const e=Math.E;
 close(softmax([2,0,-1])[0],e*e/(e*e+1+1/e),1e-12);close(e*e/(e*e+1+1/e),0.8438,1e-4);
 const p2=predictions([{logits:[2,0,-1],y:0}],2)[0];
 close(p2.conf,e/(e+1+Math.exp(-0.5)),1e-12);close(p2.conf,0.6285,1e-4);assert.equal(p2.correct,true);
});
test('a bin edge belongs to the bin below it',()=>{
 const b=bins([{conf:0.7,correct:true},{conf:1,correct:true},{conf:0.7000001,correct:false}],10,'width');
 assert.equal(b[6].count,1);assert.equal(b[7].count,1);assert.equal(b[9].count,1);
});
test('ECE on the seeded predictions matches a bin-by-bin recount, for both kinds of bins',()=>{
 for(const seed of [1,2,3])for(const T of [0.5,1,2.5,5]){
  const preds=predictions(sample(seed,600),T),n=preds.length;
  let width=0;
  for(let m=1;m<=10;m++){
   const g=preds.filter(p=>p.conf>(m-1)/10&&p.conf<=m/10+1e-12);
   if(g.length)width+=g.length/n*Math.abs(g.filter(p=>p.correct).length/g.length-g.reduce((s,p)=>s+p.conf,0)/g.length);
  }
  close(ece(preds,10,'width'),width,1e-12);
  const s=[...preds].sort((a,b)=>a.conf-b.conf);let mass=0;
  for(let m=0;m<10;m++){const g=s.slice(60*m,60*m+60);mass+=0.1*Math.abs(g.filter(p=>p.correct).length/60-g.reduce((a,p)=>a+p.conf,0)/60);}
  close(ece(preds,10,'mass'),mass,1e-12);
  assert.equal(bins(preds,10,'width').reduce((a,b)=>a+b.count,0),n);
 }
});
test('temperature changes confidence but never the predicted class, so accuracy is unchanged',()=>{
 const data=sample(4,800),a=accuracy(predictions(data,1));
 for(const T of [0.5,0.8,1.7,2.5,5])close(accuracy(predictions(data,T)),a);
 close(softmax([2,0,-1]).reduce((s,v)=>s+v,0),1);
 close(softmax([1,0])[0],1/(1+Math.exp(-1)));
});
test('the model is overconfident at T = 1 and close to calibrated at T = 2.5, its true sharpness',()=>{
 const data=sample(5,20000),p1=predictions(data,1),p25=predictions(data,SHARP);
 assert.ok(meanConfidence(p1)-accuracy(p1)>0.05);
 assert.ok(ece(p1)>0.05,`${ece(p1)}`);
 assert.ok(ece(p25)<0.015,`${ece(p25)}`);
 const T=bestTemperature(data);assert.ok(T>=2.3&&T<=2.7,`${T}`);
 assert.ok(nll(p25)<nll(p1));
 assert.deepEqual(sample(6,50),sample(6,50));
});
