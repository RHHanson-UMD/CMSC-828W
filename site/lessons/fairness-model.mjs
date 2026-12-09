// Group error rates of a thresholded score on synthetic data with two groups, labelled only A and B. In each group the
// score of a positive is N(μ₊, 1) and of a negative N(μ₋, 1), with group-specific means and base rates, so the two
// groups have different ROC curves. A person is flagged when the score is at least the group's threshold. The page
// reports each group's selection rate, true positive rate (TPR) and false positive rate (FPR), and the gaps behind
// demographic parity, equal opportunity and equalized odds. Seeded, pure, no DOM.
import {uniform,normal} from './rng.mjs';

export const GROUPS={
 A:{n:500,base:0.4,pos:1.0,neg:-1.0},
 B:{n:500,base:0.25,pos:0.6,neg:-0.6},
};
export const DEFAULTS={tA:0,tB:0,seed:1};

/** Seeded scores and outcomes for one group: the first round(base·n) people are positives. */
export function sample(spec,seed){
 const z=normal(uniform(seed)),np=Math.round(spec.base*spec.n),labels=[],scores=[];
 for(let i=0;i<spec.n;i++){const y=i<np?1:0;labels.push(y);scores.push((y?spec.pos:spec.neg)+z());}
 return {scores,labels};
}

/** Counts and rates of the rule "flag when score ≥ t". */
export function rates({scores,labels},t){
 let tp=0,fp=0,fn=0,tn=0;
 scores.forEach((s,i)=>{const f=s>=t;if(labels[i]){if(f)tp++;else fn++;}else{if(f)fp++;else tn++;}});
 const n=tp+fp+fn+tn;
 return {tp,fp,fn,tn,tpr:tp/(tp+fn),fpr:fp/(fp+tn),selection:(tp+fp)/n};
}

/** Gaps between two groups' rates: demographic parity (selection), equal opportunity (TPR), FPR, and the equalized-odds
 *  gap, the larger of the TPR and FPR gaps. */
export function gaps(a,b){
 const tpr=Math.abs(a.tpr-b.tpr),fpr=Math.abs(a.fpr-b.fpr);
 return {parity:Math.abs(a.selection-b.selection),opportunity:tpr,tpr,fpr,odds:Math.max(tpr,fpr)};
}

/** The empirical ROC curve, [FPR, TPR] at every distinct threshold from +∞ down to −∞. */
export function roc({scores,labels}){
 const order=scores.map((s,i)=>[s,labels[i]]).sort((p,q)=>q[0]-p[0]),P=labels.reduce((a,b)=>a+b,0),N=labels.length-P;
 const pts=[[0,0]];let tp=0,fp=0;
 order.forEach(([s,y],i)=>{if(y)tp++;else fp++;if(i===order.length-1||order[i+1][0]!==s)pts.push([fp/N,tp/P]);});
 return pts;
}

/** The threshold for group data that brings its TPR closest to `target` (ties: the larger threshold). */
export function matchTpr(data,target,lo=-3,hi=3,step=0.05){
 let best=null;
 for(let k=Math.round((hi-lo)/step);k>=0;k--){const t=+(lo+k*step).toFixed(6),d=Math.abs(rates(data,t).tpr-target);if(!best||d<best.d-1e-12)best={t,d};}
 return best.t;
}

/** Everything the figure shows for the two thresholds. */
export function model({tA=DEFAULTS.tA,tB=DEFAULTS.tB,seed=DEFAULTS.seed}={}){
 const A=sample(GROUPS.A,seed),B=sample(GROUPS.B,seed+1000),ra=rates(A,tA),rb=rates(B,tB);
 return {A,B,ra,rb,gaps:gaps(ra,rb),rocA:roc(A),rocB:roc(B),tA,tB};
}
