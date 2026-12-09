// The worst-case ℓ∞ perturbation of a linear classifier. For a score s(x) = w·x + b, the largest change of w·x over
// ‖δ‖∞ ≤ ε is ε‖w‖₁, reached at δ = ε sign(w), which is also the fast gradient sign step. Seeded 2-D data, no DOM.
import {uniform,normal} from './rng.mjs';

export const W=[1,0.6],B=0;
export const dot=(a,b)=>a.reduce((s,ai,i)=>s+ai*b[i],0);
export const norm1=w=>w.reduce((s,wi)=>s+Math.abs(wi),0);
export const norm2=w=>Math.sqrt(dot(w,w));
export const sign=v=>v>0?1:v<0?-1:0;

/** The largest change of w·x over the ℓ∞ ball of radius ε: ε‖w‖₁. */
export const worstLinf=(w,eps)=>eps*norm1(w);
/** The largest change of w·x over the ℓ2 ball of radius ε: ε‖w‖₂. */
export const worstL2=(w,eps)=>eps*norm2(w);

/** The fast gradient sign step for a point x with label y ∈ {−1, +1} under a loss that decreases in the margin
 *  y(w·x + b) (logistic or hinge): ∇ₓL points along −y w, so x′ = x + ε sign(∇ₓL) = x − yε sign(w). */
export const fgsm=(x,y,eps,w=W)=>x.map((xi,i)=>xi-y*eps*sign(w[i]));

/** Seeded two-class data: n points per class, class +1 around (0.9, 0.9) and class −1 around (−0.9, −0.9). */
export function points(seed=1,n=12,spread=0.8){
 const z=normal(uniform(seed)),out=[];
 for(const y of [1,-1])for(let i=0;i<n;i++)out.push({x:[0.9*y+spread*z(),0.9*y+spread*z()],y});
 return out;
}

/** Every point with its margin y·s(x), its FGSM image, and whether the attack flips a correct prediction. */
export function attack(data,eps,w=W,b=B){
 const budget=worstLinf(w,eps);
 const rows=data.map(({x,y})=>{
  const margin=y*(dot(w,x)+b),adv=fgsm(x,y,eps,w),advMargin=y*(dot(w,adv)+b);
  return {x,y,margin,adv,advMargin,correct:margin>0,flipped:margin>0&&advMargin<=0};
 });
 const n=rows.length,correct=rows.filter(r=>r.correct).length,robust=rows.filter(r=>r.advMargin>0).length;
 return {rows,budget,clean:correct/n,robust:robust/n,flipped:rows.filter(r=>r.flipped).length};
}
