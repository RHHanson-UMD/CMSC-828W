// Unsupervised domain adaptation in two dimensions. A labelled source sample and a target sample drawn from the same
// two-class Gaussian mixture rotated by an angle; a linear classifier fitted on the source alone (linear discriminant
// analysis); its source and target errors; and λ, the smallest joint error ε_S(h) + ε_T(h) of any half-plane h, found
// by a search over directions and thresholds. Seeded, pure, no DOM.
import {uniform,normal} from './rng.mjs';

/** The adaptation bound ε_T(h) ≤ ε_S(h) + ½d_HΔH + λ, as a number. */
export const bound=(epsS,halfDiv,lambda)=>epsS+halfDiv+lambda;

export const MU=1,SIGMA=0.5;
const rot=(t,[x,y])=>[Math.cos(t)*x-Math.sin(t)*y,Math.sin(t)*x+Math.cos(t)*y];

/** n points per class: class 1 around (μ, 0), class 0 around (−μ, 0), spread σ, all rotated by angle t (radians). */
export function domain(seed,n=60,t=0,mu=MU,sigma=SIGMA){
 const z=normal(uniform(seed)),out=[];
 for(const y of [1,0])for(let i=0;i<n;i++){const s=y?1:-1;out.push({x:rot(t,[s*mu+sigma*z(),sigma*z()]),y});}
 return out;
}

/** Linear discriminant analysis with equal priors: w = Σ⁻¹(m₁ − m₀), b = −w·(m₀ + m₁)/2, Σ the pooled covariance.
 *  The classifier predicts 1 when w·x + b > 0. */
export function lda(data){
 const m=[0,1].map(c=>{const pts=data.filter(p=>p.y===c);return [0,1].map(i=>pts.reduce((s,p)=>s+p.x[i],0)/pts.length);});
 let a=0,b=0,d=0;
 for(const p of data){const c=m[p.y],u=p.x[0]-c[0],v=p.x[1]-c[1];a+=u*u;b+=u*v;d+=v*v;}
 const k=data.length-2;a/=k;b/=k;d/=k;
 const det=a*d-b*b,dm=[m[1][0]-m[0][0],m[1][1]-m[0][1]];
 const w=[(d*dm[0]-b*dm[1])/det,(-b*dm[0]+a*dm[1])/det];
 return {w,b:-(w[0]*(m[0][0]+m[1][0])+w[1]*(m[0][1]+m[1][1]))/2};
}
export const predict=(h,x)=>h.w[0]*x[0]+h.w[1]*x[1]+h.b>0?1:0;
/** The fraction of a sample that h misclassifies. */
export const error=(h,data)=>data.filter(p=>predict(h,p.x)!==p.y).length/data.length;

/** λ = min over half-planes h of ε_S(h) + ε_T(h). For each of `angles` normal directions the points are sorted by
 *  their projection and every threshold between neighbours is tried, with both orientations. A search over
 *  directions can only miss the minimum, so the value returned is never below the true λ. */
export function jointError(S,T,angles=720){
 const pts=[...S.map(p=>({...p,w:1/S.length})),...T.map(p=>({...p,w:1/T.length}))];
 let best=Infinity,arg=null;
 for(let k=0;k<angles;k++){
  const phi=Math.PI*k/angles,u=[Math.cos(phi),Math.sin(phi)];
  const proj=pts.map(p=>({s:u[0]*p.x[0]+u[1]*p.x[1],y:p.y,w:p.w})).sort((a,b)=>a.s-b.s);
  // Threshold below everything: predict 1 everywhere (orientation +u), error = weight of class 0.
  let e=proj.reduce((s,p)=>s+(p.y===0?p.w:0),0);
  const total=proj.reduce((s,p)=>s+p.w,0);
  const consider=(err,i)=>{
   const c=i<0?proj[0].s-1:i>=proj.length-1?proj.at(-1).s+1:(proj[i].s+proj[i+1].s)/2;
   if(err<best-1e-12){best=err;arg={w:[u[0],u[1]],b:-c};}
   if(total-err<best-1e-12){best=total-err;arg={w:[-u[0],-u[1]],b:c};}
  };
  consider(e,-1);
  for(let i=0;i<proj.length;i++){
   e+=proj[i].y===0?-proj[i].w:proj[i].w;
   if(i<proj.length-1&&proj[i+1].s===proj[i].s)continue;
   consider(e,i);
  }
 }
 return {lambda:best,h:arg};
}

/** Everything the figure shows for a rotation angle in degrees. */
export function figure(deg,seed=1,n=60){
 const t=deg*Math.PI/180,S=domain(2*seed-1,n,0),T=domain(2*seed,n,t),h=lda(S);
 const epsS=error(h,S),epsT=error(h,T),{lambda,h:hStar}=jointError(S,T);
 return {S,T,h,hStar,epsS,epsT,lambda,gap:epsT-epsS-lambda};
}
