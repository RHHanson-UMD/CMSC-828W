// Influence functions for 1-D least squares: the scalar case (the practice question); the influence against a central
// difference of the test loss under upweighting, refitted by weighted least squares here; the exact leave-one-out
// change against a refit by direct elimination; the relation between the two (exact parameter change = estimate /
// (1 − h), plus the quadratic term of the test loss, and exact ≈ −I/n with an error that shrinks faster than the
// change itself as n grows); integrated gradients' completeness; and the worked example.
import test from 'node:test';
import assert from 'node:assert/strict';
import {uniform,normal} from '../site/lessons/rng.mjs';
import {scalarInfluence,influences,integratedGradients,model,dataset,truth} from '../site/lessons/explainability-model.mjs';

const close=(a,b,tol)=>assert.ok(Math.abs(a-b)<=tol,`${a} vs ${b}`);
/** Weighted least squares for ŷ = θ₀ + θ₁x by elimination on the 2 × 2 normal equations, written out here. */
function wls(xs,ys,w){
 const S=[[0,0],[0,0]],r=[0,0];
 xs.forEach((x,i)=>{const f=[1,x];for(let a=0;a<2;a++){r[a]+=w[i]*f[a]*ys[i];for(let b=0;b<2;b++)S[a][b]+=w[i]*f[a]*f[b];}});
 const m=S[1][0]/S[0][0],t1=(r[1]-m*r[0])/(S[1][1]-m*S[0][1]);
 return [(r[0]-S[0][1]*t1)/S[0][0],t1];
}
const testLoss=(th,t)=>0.5*(t.y-th[0]-th[1]*t.x)**2;

test('practice: H = 4, ∇L(z_test) = 2, ∇L(z) = 1 give I = −2 · ¼ · 1 = −0.5',()=>{
 close(scalarInfluence(4,2,1),-0.5,1e-15);
});

test('I is the derivative of the test loss when the point is upweighted by ε in the mean loss',()=>{
 const {xs,ys}=dataset(),t={x:0.8,y:truth(0.8)},n=xs.length,rows=influences(xs,ys,t),h=1e-5;
 rows.forEach((row,i)=>{
  const at=e=>testLoss(wls(xs,ys,xs.map((_,j)=>1/n+(j===i?e:0))),t);
  close(row.influence,(at(h)-at(-h))/(2*h),1e-6*Math.max(1,Math.abs(row.influence)));
 });
});

test('the exact leave-one-out change matches a refit without the point, and relates to the estimate through the leverage',()=>{
 const {xs,ys}=dataset({movedY:3}),t={x:-0.4,y:truth(-0.4)},n=xs.length,rows=influences(xs,ys,t),full=wls(xs,ys,xs.map(()=>1));
 const gT=[-(t.y-full[0]-full[1]*t.x),-(t.y-full[0]-full[1]*t.x)*t.x];
 rows.forEach((row,i)=>{
  const loo=wls(xs.filter((_,j)=>j!==i),ys.filter((_,j)=>j!==i),new Array(n-1).fill(1));
  close(row.exact,testLoss(loo,t)-testLoss(full,t),1e-10);
  // Exact parameter change = (the first-order estimate of the change) / (1 − h); the estimate's test-loss change is
  // −I/n, and the test loss is quadratic in θ, so exact = (−I/n)/(1 − h) + ½(φ_testᵀΔθ)².
  const d=[loo[0]-full[0],loo[1]-full[1]];
  close(gT[0]*d[0]+gT[1]*d[1],row.estimate/(1-row.leverage),1e-10);
  close(row.exact,row.estimate/(1-row.leverage)+0.5*(d[0]+d[1]*t.x)**2,1e-10);
 });
 close(rows.reduce((s,r)=>s+r.leverage,0),2,1e-10);
});

test('for a test point the fit gets wrong, the leave-one-out change is about −I/n, with a relative gap that shrinks like 1/n',()=>{
 const rel=[];
 for(const n of [20,80,320]){
  const u=uniform(n),z=normal(uniform(n+1)),xs=Array.from({length:n},()=>2*u()-1),ys=xs.map(x=>truth(x)+0.4*z());
  const rows=influences(xs,ys,{x:0.5,y:truth(0.5)+1});
  const gap=rows.reduce((s,r)=>s+Math.abs(r.exact-r.estimate),0),size=rows.reduce((s,r)=>s+Math.abs(r.exact),0);
  rel.push(gap/size);
 }
 assert.ok(rel[0]>2*rel[1]&&rel[1]>2*rel[2]&&rel[2]<0.02,String(rel));
 const m=model();
 assert.ok(m.worst<0.05,String(m.worst));
 assert.deepEqual(model({seed:4}),model({seed:4}));
});

test('integrated gradients add up to f(x) − f(x′) (completeness)',()=>{
 const f=([a,b])=>Math.tanh(a*b)+a*a,gradF=([a,b])=>{const s=1-Math.tanh(a*b)**2;return [s*b+2*a,s*a];};
 const x=[1.2,-0.7],base=[0,0],ig=integratedGradients(gradF,x,base,2000);
 close(ig[0]+ig[1],f(x)-f(base),1e-5);
 // For a linear model the attributions are wᵢ(xᵢ − x′ᵢ) exactly.
 const lin=integratedGradients(()=>[3,-2],[1,2],[0.5,0.5],10);close(lin[0],1.5,1e-12);close(lin[1],-3,1e-12);
});

test('worked example: estimating a mean from 2, 3, 4, 5, 6 with a test target of 5, the point 6',()=>{
 // L = ½(y − θ)², so θ̂ = 4, H = 1, ∇L(z_test) = θ̂ − 5 = −1 and ∇L(6) = θ̂ − 6 = −2.
 const I=scalarInfluence(1,4-5,4-6);close(I,-2,1e-15);
 close(-I/5,0.4,1e-15);
 // Removing 6 moves θ̂ to 3.5: the change −0.5 is the estimate −0.4 divided by 1 − h = 1 − 1/5.
 close(-0.4/(1-1/5),-0.5,1e-15);
 const before=0.5*(5-4)**2,after=0.5*(5-3.5)**2;close(after-before,0.625,1e-15);
 close(0.4/(1-1/5)+0.5*0.5**2,0.625,1e-15);
});
