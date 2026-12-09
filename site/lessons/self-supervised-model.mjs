// Contrastive learning with two-dimensional embeddings on the unit circle. There are N items with two views each, so
// 2N embeddings z_i = (cos φ_i, sin φ_i); views 2m and 2m + 1 are a positive pair and every other view is a negative.
// The InfoNCE loss with cosine similarity and temperature τ, its exact gradient with respect to the angles, and
// gradient steps on the embeddings themselves (no encoder). Seeded, pure, no DOM.
import {uniform} from './rng.mjs';

/** InfoNCE for one anchor with positive logit s₊ and negative logits s_j:
 *  −log(e^{s₊/τ} / (e^{s₊/τ} + Σ_j e^{s_j/τ})), computed with the largest logit subtracted first. */
export function infoNCE(sPos,sNeg,tau=1){
 const z=[sPos,...sNeg].map(s=>s/tau),m=Math.max(...z);
 return m-z[0]+Math.log(z.reduce((a,v)=>a+Math.exp(v-m),0));
}
/** The softmax weights of the positive and of each negative: p₊ and p_j. */
export function weights(sPos,sNeg,tau=1){
 const z=[sPos,...sNeg].map(s=>s/tau),m=Math.max(...z),e=z.map(v=>Math.exp(v-m)),t=e.reduce((a,v)=>a+v,0);
 return {pos:e[0]/t,neg:e.slice(1).map(v=>v/t)};
}
/** ∂L/∂s₊ = −(1 − p₊)/τ and ∂L/∂s_j = p_j/τ. */
export function infoNCEGrad(sPos,sNeg,tau=1){
 const p=weights(sPos,sNeg,tau);
 return {pos:-(1-p.pos)/tau,neg:p.neg.map(v=>v/tau)};
}

/** The positive partner of view i. */
export const partner=i=>i^1;
/** Cosine similarity of the unit vectors at angles a and b. */
export const sim=(a,b)=>Math.cos(a-b);
export const embed=phi=>phi.map(a=>[Math.cos(a),Math.sin(a)]);

/** The mean InfoNCE loss over all 2N anchors. Each anchor's negatives are the 2N − 2 views of the other items. */
export function loss(phi,tau){
 let total=0;
 for(let i=0;i<phi.length;i++){
  const neg=[];for(let k=0;k<phi.length;k++)if(k!==i&&k!==partner(i))neg.push(sim(phi[i],phi[k]));
  total+=infoNCE(sim(phi[i],phi[partner(i)]),neg,tau);
 }
 return total/phi.length;
}
/** ∂L/∂φ: through s_ik = cos(φ_i − φ_k), with ∂s_ik/∂φ_i = −sin(φ_i − φ_k) and ∂s_ik/∂φ_k = sin(φ_i − φ_k). */
export function gradient(phi,tau){
 const n=phi.length,g=new Array(n).fill(0);
 for(let i=0;i<n;i++){
  const others=[];for(let k=0;k<n;k++)if(k!==i&&k!==partner(i))others.push(k);
  const d=infoNCEGrad(sim(phi[i],phi[partner(i)]),others.map(k=>sim(phi[i],phi[k])),tau);
  const add=(k,dl)=>{const s=Math.sin(phi[i]-phi[k]);g[i]+=-dl*s/n;g[k]+=dl*s/n;};
  add(partner(i),d.pos);others.forEach((k,j)=>add(k,d.neg[j]));
 }
 return g;
}
/** One gradient step φ ← φ − η∇L. */
export const step=(phi,tau,eta)=>{const g=gradient(phi,tau);return phi.map((a,i)=>a-eta*g[i]);};

/** Starting angles for `items` items: each view at an independent uniform angle, so positives start far apart. */
export function init(seed,items=6){const u=uniform(seed);return Array.from({length:2*items},()=>2*Math.PI*u());}

/** Mean cosine similarity of positive pairs and of negative pairs. */
export function stats(phi){
 let pos=0,np=0,neg=0,nn=0;
 for(let i=0;i<phi.length;i++)for(let k=i+1;k<phi.length;k++){
  if(k===partner(i)){pos+=sim(phi[i],phi[k]);np++;}else{neg+=sim(phi[i],phi[k]);nn++;}
 }
 return {pos:pos/np,neg:neg/nn};
}

/** Everything the figure shows for angles phi: the points, the loss and the mean similarities. */
export function figure(phi,tau){return {points:embed(phi),loss:loss(phi,tau),...stats(phi)};}
