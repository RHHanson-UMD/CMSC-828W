// Scaled dot-product attention on a toy sequence: softmax(c·QKᵀ)V with c = d_k^(−a); a = ½ is the standard 1/√d_k.
// Keys and query noise have independent standard normal components, and query i is (noise + w·key MATCH[i])/√(1 + w²)
// with w = β/√d_k, so every component has unit variance, a query–key score has variance about d_k before scaling, and
// the matching key's score is larger by about β√d_k: after the 1/√d_k scaling the scores look alike at every d_k. The components are drawn once for the largest d_k and
// the first d_k are used, so the sequence keeps its identity as d_k changes. Seeded, pure, no DOM.
import {uniform,normal} from './rng.mjs';

/** The factor 1/√d_k applied to QKᵀ. */
export const scaleFactor=dk=>1/Math.sqrt(dk);

/** Softmax of one row, shifted by its maximum for stability. */
export function softmax(row){
 const top=Math.max(...row),e=row.map(v=>Math.exp(v-top)),s=e.reduce((a,b)=>a+b,0);
 return e.map(v=>v/s);
}
const dot=(a,b)=>a.reduce((s,v,i)=>s+v*b[i],0);

/** Attention with factor c: scores c·QKᵀ, row-wise softmax weights, and outputs weights·V. */
export function attention(Q,K,V,c){
 const scores=Q.map(q=>K.map(k=>c*dot(q,k))),weights=scores.map(softmax);
 const out=weights.map(w=>V[0].map((_,j)=>w.reduce((s,a,i)=>s+a*V[i][j],0)));
 return {scores,weights,out};
}

/** Entropy in nats of a probability vector. */
export const entropy=p=>-p.reduce((s,v)=>s+(v>0?v*Math.log(v):0),0);

/** Standard deviation of all entries of a matrix about their mean. */
export function spread(M){
 const all=M.flat(),mean=all.reduce((s,v)=>s+v,0)/all.length;
 return Math.sqrt(all.reduce((s,v)=>s+(v-mean)**2,0)/all.length);
}

export const DEFAULTS={n:6,maxDk:256,dk:64,a:0.5,beta:3,dv:2,seed:2};
/** Query i leans toward key MATCH[i]. */
export const MATCH=[1,2,0,4,5,3];

/** Seeded toy sequence with dk components: n keys and queries, and values in ℝ^dv. */
export function sequence({n=DEFAULTS.n,dk=DEFAULTS.maxDk,maxDk=DEFAULTS.maxDk,beta=DEFAULTS.beta,dv=DEFAULTS.dv,seed=DEFAULTS.seed}={}){
 const z=normal(uniform(seed)),draw=()=>Array.from({length:n},()=>Array.from({length:maxDk},()=>z()).slice(0,dk));
 const K=draw(),noise=draw(),w=beta/Math.sqrt(dk),norm=Math.sqrt(1+w*w);
 const Q=noise.map((row,i)=>row.map((v,j)=>(v+w*K[MATCH[i%MATCH.length]%n][j])/norm));
 const V=Array.from({length:n},()=>Array.from({length:dv},()=>z()));
 return {Q,K,V};
}

/** Everything the figure shows for key dimension dk and scale exponent a (factor dk^(−a)). */
export function model({dk=DEFAULTS.dk,a=DEFAULTS.a,seed=DEFAULTS.seed}={}){
 const {Q,K,V}=sequence({dk,seed});
 const c=dk**-a,{scores,weights,out}=attention(Q,K,V,c);
 const maxWeight=weights.reduce((s,w)=>s+Math.max(...w),0)/weights.length;
 const meanEntropy=weights.reduce((s,w)=>s+entropy(w),0)/weights.length;
 return {dk,a,c,scores,weights,out,scoreSd:spread(scores),maxWeight,meanEntropy,n:weights.length};
}
