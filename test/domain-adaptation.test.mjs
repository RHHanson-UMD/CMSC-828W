// The adaptation bound's arithmetic, the source classifier's errors recounted directly, λ checked against an exact
// search over all lines through pairs of sample points, and the worked example's Gaussian errors against a normal
// distribution function computed by Simpson integration of the density.
import test from 'node:test';
import assert from 'node:assert/strict';
import {bound,domain,lda,error,jointError,figure} from '../site/lessons/domain-adaptation-model.mjs';

const close=(a,b,tol=1e-12)=>assert.ok(Math.abs(a-b)<=tol,`${a} vs ${b}`);
/** Φ(x) = ½ + ∫₀ˣ φ, by composite Simpson's rule with 2000 panels. */
function Phi(x){
 const n=2000,h=x/n,f=t=>Math.exp(-t*t/2)/Math.sqrt(2*Math.PI);let s=f(0)+f(x);
 for(let i=1;i<n;i++)s+=(i%2?4:2)*f(i*h);
 return 0.5+s*h/3;
}
/** Exact λ for half-planes on a finite sample: an optimal boundary can be moved until it passes through two sample
 *  points without changing any other point's side, so try every line through two points, each of the two points on
 *  either side, and both orientations. */
function exactJoint(S,T){
 const pts=[...S.map(p=>({...p,w:1/S.length})),...T.map(p=>({...p,w:1/T.length}))];let best=Infinity;
 for(let i=0;i<pts.length;i++)for(let j=i+1;j<pts.length;j++){
  const [a,b]=[pts[i].x,pts[j].x],n=[-(b[1]-a[1]),b[0]-a[0]];
  const side=pts.map(p=>n[0]*(p.x[0]-a[0])+n[1]*(p.x[1]-a[1]));
  for(const o of [1,-1])for(const si of [0,1])for(const sj of [0,1]){
   let e=0;
   pts.forEach((p,k)=>{const pred=k===i?si:k===j?sj:(o*side[k]>0?1:0);if(pred!==p.y)e+=p.w;});
   best=Math.min(best,e);
  }
 }
 return best;
}

test('practice: ε_S = 0.05, ½d = 0.2, λ = 0.03 bound the target error by 0.28',()=>close(bound(0.05,0.2,0.03),0.28,1e-12));

test('the source classifier\'s errors match a direct recount of its predictions',()=>{
 for(const seed of [1,2,3])for(const deg of [0,30,60,90]){
  const r=figure(deg,seed);
  const count=D=>D.filter(p=>((r.h.w[0]*p.x[0]+r.h.w[1]*p.x[1]+r.h.b>0)?1:0)!==p.y).length/D.length;
  close(r.epsS,count(r.S));close(r.epsT,count(r.T));
  assert.equal(r.S.length,120);assert.equal(r.T.length,120);
 }
});

test('LDA on a large source sample recovers the boundary x₁ = 0, and its target error approaches Φ(−μ cos t/σ)',()=>{
 const S=domain(11,20000,0),h=lda(S);
 assert.ok(Math.abs(h.w[1]/h.w[0])<0.03&&Math.abs(h.b/h.w[0])<0.03,JSON.stringify(h));
 for(const deg of [0,45,60]){
  const t=deg*Math.PI/180,T=domain(12,20000,t);
  close(error(h,T),Phi(-Math.cos(t)/0.5),0.01);
 }
});

test('λ from the direction search is never below the exact value and is within one point of it',()=>{
 for(const seed of [1,2])for(const deg of [0,40,80]){
  const t=deg*Math.PI/180,S=domain(2*seed-1,20,0),T=domain(2*seed,20,t);
  const exact=exactJoint(S,T),{lambda}=jointError(S,T);
  assert.ok(lambda>=exact-1e-12,`${lambda} < ${exact}`);
  assert.ok(lambda<=exact+1/40+1e-12,`${lambda} vs ${exact}`);
 }
});

test('the half-plane the search returns has joint error λ when recounted, and the source classifier is no better',()=>{
 for(const seed of [1,2,3,4])for(let deg=0;deg<=90;deg+=10){
  const r=figure(deg,seed);
  const count=D=>D.filter(p=>((r.hStar.w[0]*p.x[0]+r.hStar.w[1]*p.x[1]+r.hStar.b>0)?1:0)!==p.y).length/D.length;
  close(count(r.S)+count(r.T),r.lambda,1e-12);
  assert.ok(r.lambda<=r.epsS+r.epsT+1e-12);
  close(r.gap,r.epsT-r.epsS-r.lambda);
 }
 assert.deepEqual(figure(30,5),figure(30,5));
});

test('worked example: μ = 1, σ = 0.5, rotation 60°',()=>{
 const epsS=Phi(-2),epsT=Phi(-1),lambda=2*Phi(-Math.sqrt(3));
 close(epsS,0.0227501319,1e-9);close(epsT,0.1586552539,1e-9);close(lambda,0.0832645,1e-6);
 close(epsT-epsS-lambda,0.0526406,1e-6);
 // λ: population joint error of the half-plane with unit normal at angle φ and offset c, scanned over a grid.
 const t=Math.PI/3,err=(phi,c,rotation)=>{
  // Projection of a class mean (±μ along angle `rotation`) on the normal, and the misclassified tail of each class.
  const m=Math.cos(phi-rotation);return 0.5*(Phi((c-m)/0.5)+Phi((-c-m)/0.5));
 };
 let best=Infinity,arg=null;
 for(let i=0;i<=180;i++)for(let j=-20;j<=20;j++){const phi=Math.PI*i/180-Math.PI/2,c=j/100,v=err(phi,c,0)+err(phi,c,t);if(v<best){best=v;arg=[i-90,c];}}
 close(best,lambda,1e-9);assert.deepEqual(arg,[30,0]);
 close(bound(0.0228,0.15,0.0833),0.2561,1e-12);
});
