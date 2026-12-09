// Calibration of a seeded three-class classifier. True class probabilities are softmax(u) for seeded logits u, the
// label is drawn from them, and the model's logits are SHARP·u: it ranks the classes correctly but is overconfident.
// Temperature scaling divides the logits by T. Expected calibration error with equal-width or equal-mass bins, the
// reliability-diagram bins, accuracy, mean confidence and negative log-likelihood. Seeded, pure, no DOM.
import {uniform,normal} from './rng.mjs';

export const K=3,SHARP=2.5,SPREAD=1.2;

export function softmax(z){const m=Math.max(...z),e=z.map(v=>Math.exp(v-m)),s=e.reduce((a,b)=>a+b,0);return e.map(v=>v/s);}
const argmax=a=>a.reduce((b,v,i)=>v>a[b]?i:b,0);

/** n seeded examples, each with the model's logits and a label drawn from the true probabilities softmax(u). */
export function sample(seed=1,n=1500){
 const r=uniform(seed),z=normal(r),out=[];
 for(let i=0;i<n;i++){
  const u=Array.from({length:K},()=>SPREAD*z()),p=softmax(u);
  let v=r(),y=0;while(y<K-1&&v>=p[y]){v-=p[y];y++;}
  out.push({logits:u.map(x=>SHARP*x),y});
 }
 return out;
}

/** Predictions at temperature T: confidence (the largest probability), whether the predicted class is right, and the
 *  probability given to the true label. Dividing by T > 0 never changes the predicted class. */
export const predictions=(data,T)=>data.map(({logits,y})=>{
 const p=softmax(logits.map(v=>v/T)),k=argmax(logits);
 return {conf:p[k],correct:k===y,pTrue:p[y]};
});

/** Bins for M equal-width intervals (0, 1/M], (1/M, 2/M], …, ((M−1)/M, 1], or for M equal-mass groups of the
 *  predictions sorted by confidence (group m holds sorted positions ⌊mn/M⌋ to ⌊(m+1)n/M⌋ − 1). Each bin reports
 *  its count, accuracy and mean confidence; empty bins are kept with count 0. */
export function bins(preds,M=10,kind='width'){
 const groups=Array.from({length:M},()=>[]);
 if(kind==='width')for(const p of preds)groups[Math.min(M-1,Math.max(0,Math.ceil(p.conf*M-1e-9)-1))].push(p);
 else{const s=[...preds].sort((a,b)=>a.conf-b.conf),n=s.length;for(let m=0;m<M;m++)groups[m]=s.slice(Math.floor(m*n/M),Math.floor((m+1)*n/M));}
 return groups.map((g,m)=>({
  lo:kind==='width'?m/M:g.length?g[0].conf:null,hi:kind==='width'?(m+1)/M:g.length?g.at(-1).conf:null,count:g.length,
  acc:g.length?g.filter(p=>p.correct).length/g.length:null,conf:g.length?g.reduce((s,p)=>s+p.conf,0)/g.length:null,
 }));
}
/** ECE = Σ_m (|B_m|/n)·|acc(B_m) − conf(B_m)|. */
export function ece(preds,M=10,kind='width'){
 const n=preds.length;return bins(preds,M,kind).reduce((s,b)=>s+(b.count?b.count/n*Math.abs(b.acc-b.conf):0),0);
}
export const accuracy=preds=>preds.filter(p=>p.correct).length/preds.length;
export const meanConfidence=preds=>preds.reduce((s,p)=>s+p.conf,0)/preds.length;
export const nll=preds=>-preds.reduce((s,p)=>s+Math.log(p.pTrue),0)/preds.length;

/** The temperature on the grid lo, lo + step, …, hi with the smallest negative log-likelihood. */
export function bestTemperature(data,lo=0.5,hi=5,step=0.1){
 let best=null,val=Infinity;
 for(let i=0;lo+i*step<=hi+1e-9;i++){const T=+(lo+i*step).toFixed(6),v=nll(predictions(data,T));if(v<val){val=v;best=T;}}
 return best;
}
