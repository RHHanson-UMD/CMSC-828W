// The linear worst case under ℓ∞ and ℓ2, checked by enumerating the corners of the ℓ∞ box and by scanning directions
// on the ℓ2 sphere, and the figure's flip rule checked against the box corners of every point.
import test from 'node:test';
import assert from 'node:assert/strict';
import {worstLinf,worstL2,fgsm,points,attack,W,B} from '../site/lessons/adversarial-robustness-model.mjs';

const close=(a,b,tol=1e-12)=>assert.ok(Math.abs(a-b)<=tol,`${a} vs ${b}`);
/** max of w·δ over the 2ⁿ corners of the box ‖δ‖∞ ≤ ε (a linear function's maximum over a box is at a corner). */
function cornerMax(w,eps){
 let best=-Infinity;
 for(let mask=0;mask<2**w.length;mask++){let v=0;for(let i=0;i<w.length;i++)v+=w[i]*((mask>>i)&1?eps:-eps);best=Math.max(best,v);}
 return best;
}
const dotp=(a,b)=>a.reduce((s,ai,i)=>s+ai*b[i],0);

test('practice: w = (3, −1, 2), ε = 0.1 in ℓ∞ changes w·x by at most 0.6',()=>{
 close(cornerMax([3,-1,2],0.1),0.6);
 close(worstLinf([3,-1,2],0.1),0.6);
});
test('ε‖w‖₁ equals the largest corner value for several weight vectors',()=>{
 for(const w of [[1,0.6],[0.5,-2,1],[-0.3,0.7,0,2.5,-1.1]])for(const eps of [0.05,0.2,1])close(worstLinf(w,eps),cornerMax(w,eps),1e-12);
});
test('worked example: w = (0.5, −2, 1), x = (0.4, −0.1, 0.2), ε = 0.2',()=>{
 const w=[0.5,-2,1],x=[0.4,-0.1,0.2];
 close(dotp(w,x),0.6);close(worstLinf(w,0.2),0.7);
 const adv=fgsm(x,1,0.2,w);
 adv.forEach((v,i)=>close(v,[0.2,0.1,0][i],1e-12));
 close(dotp(w,adv),-0.1,1e-12);
 close(0.6/3.5,0.1714285714,1e-9);
 // ℓ2: scan unit directions on a fine grid of the sphere; the best value approaches 0.2·√5.25 from below.
 let best=-Infinity;
 for(let a=0;a<=400;a++)for(let b=0;b<800;b++){const t=Math.PI*a/400,p=2*Math.PI*b/800,u=[Math.sin(t)*Math.cos(p),Math.sin(t)*Math.sin(p),Math.cos(t)];best=Math.max(best,0.2*dotp(w,u));}
 assert.ok(best<=worstL2(w,0.2)+1e-12&&best>worstL2(w,0.2)-1e-3,`${best}`);
 close(worstL2(w,0.2),0.4582575695,1e-9);
});
test('the figure flips a correct point exactly when a corner of its box crosses the boundary',()=>{
 for(const seed of [1,2,3])for(const eps of [0,0.25,0.5,1]){
  const r=attack(points(seed),eps);
  for(const row of r.rows){
   const [x0,x1]=row.x;let worst=Infinity;
   for(const d0 of [-eps,eps])for(const d1 of [-eps,eps])worst=Math.min(worst,row.y*(W[0]*(x0+d0)+W[1]*(x1+d1)+B));
   close(row.advMargin,worst,1e-9);
   assert.equal(row.flipped,row.y*(W[0]*x0+W[1]*x1+B)>0&&worst<=0);
  }
 }
 assert.deepEqual(points(4),points(4));
});
