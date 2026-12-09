// DP-SGD: the clipping factor (the practice question); clipped norms, directions and the sensitivity of the clipped
// sum to removing one example; the noise level σC by simulation; and the exact Gaussian privacy curve against a direct
// numerical integral of the hockey-stick divergence, with the classical calibration meeting its δ.
import test from 'node:test';
import assert from 'node:assert/strict';
import {clipFactor,clip,perExample,privateGradient,Phi,gaussianDelta,epsilonFor,classicalSigma,figure} from '../site/lessons/privacy-model.mjs';
import {uniform,normal} from '../site/lessons/rng.mjs';

const close=(a,b,tol)=>assert.ok(Math.abs(a-b)<=tol,`${a} vs ${b}`);
const norm=g=>Math.hypot(...g);

/** δ(ε) = ∫ max(0, p(x) − e^ε q(x)) dx for p = N(μ, 1) and q = N(0, 1), by the midpoint rule on a fine grid. */
function hockeyStick(eps,mu){
 const pdf=(x,m)=>Math.exp(-((x-m)**2)/2)/Math.sqrt(2*Math.PI),h=1e-4;let s=0;
 for(let x=-12;x<12+mu;x+=h){const m=x+h/2;s+=Math.max(0,pdf(m,mu)-Math.exp(eps)*pdf(m,0))*h;}
 return s;
}

test('practice: a gradient of norm 5 clipped to C = 1 is scaled by 0.2',()=>{
 close(clipFactor([3,4],1),0.2,1e-12);
 close(clipFactor([5],1),0.2,1e-12);
});

test('clipping caps the norm at C, keeps the direction, and leaves small gradients alone',()=>{
 const grads=perExample(7,40);
 for(const C of [0.3,1,2.5])for(const g of grads){
  const c=clip(g,C);
  assert.ok(norm(c)<=C+1e-12);
  if(norm(g)<=C)assert.deepEqual(c,g);
  else{close(norm(c),C,1e-12);close(c[0]*g[1]-c[1]*g[0],0,1e-12);assert.ok(c[0]*g[0]+c[1]*g[1]>0);}
 }
 assert.deepEqual(clip([0,0],1),[0,0]);
});

test('removing any one example changes the clipped sum by at most C, the sensitivity the noise is scaled to',()=>{
 const grads=perExample(3,15);
 for(const C of [0.5,1,2]){
  const full=privateGradient(grads,C,0).sum;
  let worst=0;
  for(let i=0;i<grads.length;i++){
   const rest=privateGradient(grads.filter((_,j)=>j!==i),C,0).sum;
   worst=Math.max(worst,Math.hypot(full[0]-rest[0],full[1]-rest[1]));
  }
  assert.ok(worst<=C+1e-12,String(worst));
  // Without clipping, removing the largest example would move the sum by its own norm, which exceeds C here.
  assert.ok(Math.max(...grads.map(norm))>C);
 }
});

test('the added noise has standard deviation σC per coordinate, and the noisy mean is unbiased for the clipped mean',()=>{
 const grads=perExample(),C=0.8,sigma=1.3,N=20000;let s=[0,0],s2=[0,0],m=[0,0];
 for(let k=1;k<=N;k++){
  const r=privateGradient(grads,C,sigma,k);
  for(const d of [0,1]){s[d]+=r.noise[d];s2[d]+=r.noise[d]**2;m[d]+=r.noisy[d];}
 }
 const ref=privateGradient(grads,C,0);
 for(const d of [0,1]){
  close(s[d]/N,0,0.03);close(Math.sqrt(s2[d]/N-(s[d]/N)**2),sigma*C,0.03);
  close(m[d]/N,ref.clippedMean[d],0.03/grads.length*4);
 }
 close(ref.noiseStd,0,0);close(privateGradient(grads,C,sigma).noiseStd,sigma*C/grads.length,1e-15);
});

test('the Gaussian privacy curve matches a direct integral of the hockey-stick divergence',()=>{
 close(Phi(0),0.5,1e-15);close(Phi(1.959963985),0.975,1e-9);close(Phi(-5),2.866515719e-7,1e-15);
 for(const [eps,mu] of [[0.5,1],[1,0.5],[2,1.5],[0.1,0.2]])close(gaussianDelta(eps,mu),hockeyStick(eps,mu),1e-6);
 // epsilonFor inverts the curve, and more noise gives a smaller ε for the same δ.
 for(const sigma of [0.8,1,2,4]){const e=epsilonFor(1e-5,sigma);close(gaussianDelta(e,1/sigma),1e-5,1e-12);}
 assert.ok(epsilonFor(1e-5,2)<epsilonFor(1e-5,1));
});

test('the classical calibration √(2 ln(1.25/δ))/ε meets its (ε, δ) for ε below 1',()=>{
 for(const eps of [0.1,0.5,0.9])for(const delta of [1e-3,1e-5,1e-7]){
  const sigma=classicalSigma(eps,delta);
  assert.ok(gaussianDelta(eps,1/sigma)<=delta,`${eps} ${delta}`);
 }
});

test('worked example: g = (1.2, −1.6) clipped to C = 0.5; four examples with σ = 1.1; one release at ε = 0.5',()=>{
 close(clipFactor([1.2,-1.6],0.5),0.25,1e-12);
 const c=clip([1.2,-1.6],0.5);close(c[0],0.3,1e-12);close(c[1],-0.4,1e-12);
 close(privateGradient([[1.2,-1.6],[0.1,0],[0,0.2],[0.3,0.3]],0.5,1.1).noiseStd,0.1375,1e-12);
 close(classicalSigma(0.5,1e-5),9.6897,0.0001);
 assert.deepEqual(figure({C:0.7}),figure({C:0.7}));
});
