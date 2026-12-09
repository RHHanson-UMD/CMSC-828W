// Group error rates: the equal-opportunity gap (the practice question); rates against a separate count; the gaps'
// definitions; the empirical ROC curve against rates at each threshold; the simulated TPR and FPR against the normal
// tail probabilities they estimate; a threshold that matches TPRs closes the equal-opportunity gap but can leave an
// FPR gap; and the worked example.
import test from 'node:test';
import assert from 'node:assert/strict';
import {GROUPS,sample,rates,gaps,roc,matchTpr,model} from '../site/lessons/fairness-model.mjs';

const close=(a,b,tol)=>assert.ok(Math.abs(a-b)<=tol,`${a} vs ${b}`);
/** Standard normal upper tail P(Z ≥ z): a power series for Φ(z) − ½ when z < 3, a continued fraction beyond. */
function upper(z){
 if(z<0)return 1-upper(-z);
 if(z<3){let term=z,sum=z;for(let k=1;k<200;k++){term*=z*z/(2*k+1);sum+=term;}return 0.5-Math.exp(-z*z/2)/Math.sqrt(2*Math.PI)*sum;}
 let f=0;for(let k=60;k>=1;k--)f=k/(z+f);return Math.exp(-z*z/2)/Math.sqrt(2*Math.PI)/(z+f);
}

test('practice: TPR 0.8 for group A and 0.6 for group B give an equal-opportunity gap of 0.2',()=>{
 close(gaps({tpr:0.8,fpr:0.1,selection:0.3},{tpr:0.6,fpr:0.1,selection:0.3}).opportunity,0.2,1e-12);
});

test('rates agree with a separate count of flagged positives and negatives',()=>{
 const d=sample(GROUPS.B,7);
 for(const t of [-1,0,0.37,2]){
  const r=rates(d,t),pos=d.scores.filter((_,i)=>d.labels[i]===1),neg=d.scores.filter((_,i)=>d.labels[i]===0);
  close(r.tpr,pos.filter(s=>s>=t).length/pos.length,1e-15);
  close(r.fpr,neg.filter(s=>s>=t).length/neg.length,1e-15);
  close(r.selection,d.scores.filter(s=>s>=t).length/d.scores.length,1e-15);
  assert.equal(r.tp+r.fp+r.fn+r.tn,GROUPS.B.n);
 }
});

test('the gaps follow their definitions; equalized odds takes the larger of the TPR and FPR gaps',()=>{
 const g=gaps({tpr:0.7,fpr:0.3,selection:0.5},{tpr:0.65,fpr:0.1,selection:0.2});
 close(g.parity,0.3,1e-12);close(g.tpr,0.05,1e-12);close(g.fpr,0.2,1e-12);close(g.odds,0.2,1e-12);
});

test('the ROC curve runs from (0, 0) to (1, 1), never falls, and passes through every threshold’s (FPR, TPR)',()=>{
 const d=sample(GROUPS.A,3),c=roc(d);
 assert.deepEqual(c[0],[0,0]);assert.deepEqual(c.at(-1),[1,1]);
 for(let i=1;i<c.length;i++)assert.ok(c[i][0]>=c[i-1][0]&&c[i][1]>=c[i-1][1]);
 for(const s of d.scores.slice(0,40)){const r=rates(d,s);assert.ok(c.some(([f,t])=>Math.abs(f-r.fpr)<1e-12&&Math.abs(t-r.tpr)<1e-12));}
});

test('with many samples, TPR and FPR approach the normal tail probabilities P(Z ≥ t − μ)',()=>{
 close(upper(0),0.5,1e-12);close(upper(1.959964),0.025,1e-6);close(upper(4),3.167124e-5,1e-10);
 for(const [name,t] of [['A',0.3],['B',-0.2]]){
  const spec={...GROUPS[name],n:40000},r=rates(sample(spec,11),t);
  close(r.tpr,upper(t-spec.pos),0.012);close(r.fpr,upper(t-spec.neg),0.012);
 }
});

test('matching TPRs closes the equal-opportunity gap, but the groups’ different ROC curves leave an FPR gap',()=>{
 const m0=model({tA:0.2}),tB=matchTpr(m0.B,m0.ra.tpr),m=model({tA:0.2,tB});
 assert.ok(m.gaps.opportunity<0.03,String(m.gaps.opportunity));
 assert.ok(m.gaps.fpr>0.05,String(m.gaps.fpr));
 assert.ok(m.gaps.odds>=m.gaps.opportunity);
 assert.deepEqual(model({seed:3}),model({seed:3}));
});

test('worked example: A flags 36 of 40 positives and 24 of 160 negatives; B flags 39 of 60 and 14 of 140',()=>{
 const a={tpr:36/40,fpr:24/160,selection:(36+24)/200},b={tpr:39/60,fpr:14/140,selection:(39+14)/200};
 const g=gaps(a,b);
 close(a.tpr,0.9,1e-12);close(b.tpr,0.65,1e-12);close(a.fpr,0.15,1e-12);close(b.fpr,0.1,1e-12);
 close(g.opportunity,0.25,1e-12);close(g.fpr,0.05,1e-12);close(g.odds,0.25,1e-12);
 close(a.selection,0.3,1e-12);close(b.selection,0.265,1e-12);close(g.parity,0.035,1e-12);
});
