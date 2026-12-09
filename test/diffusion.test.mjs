// The closed form q(x_t | x₀) = N(√ᾱ_t x₀, (1 − ᾱ_t)) against the step-by-step recursions for the mean coefficient
// and the variance, and against a seeded simulation of the chain; the marginal density against numerical integration
// and against moments of the noised samples; the score against a finite difference; and the worked example.
import test from 'node:test';
import assert from 'node:assert/strict';
import {T,MODES,schedule,noiseStd,signalScale,snr,sample,noised,marginal,score,histogram} from '../site/lessons/diffusion-model.mjs';

const close=(a,b,tol)=>assert.ok(Math.abs(a-b)<=tol,`${a} vs ${b}`);
/** A small independent generator (a linear congruential generator and Box–Muller), so the chain test does not reuse
 *  the figure's random numbers. */
function gauss(seed){let s=seed>>>0;const u=()=>{s=(Math.imul(s,1664525)+1013904223)>>>0;return (s+0.5)/4294967296;};return ()=>Math.sqrt(-2*Math.log(u()))*Math.cos(2*Math.PI*u());}

test('practice: ᾱ_t = 0.64 gives noise standard deviation 0.6',()=>{
 close(noiseStd(0.64),0.6,1e-15);close(signalScale(0.64),0.8,1e-15);
});
test('ᾱ_t agrees with the one-step recursions: mean coefficient c_t = √α_t c_{t−1}, variance v_t = α_t v_{t−1} + β_t',()=>{
 const {beta,alpha,alphaBar}=schedule();let c=1,v=0;
 assert.equal(beta.length,T+1);close(beta[1],1e-4,1e-18);close(beta[T],0.02,1e-15);
 for(let t=1;t<=T;t++){c*=Math.sqrt(1-beta[t]);v=(1-beta[t])*v+beta[t];close(c*c,alphaBar[t],1e-12);close(v,1-alphaBar[t],1e-12);close(alpha[t],1-beta[t],0);}
 assert.ok(alphaBar[T]<1e-4&&alphaBar[T]>1e-5,`${alphaBar[T]}`);
});
test('a simulated chain x_t = √α_t x_{t−1} + √β_t ε_t has mean √ᾱ_t x₀ and variance 1 − ᾱ_t',()=>{
 const {beta,alphaBar}=schedule(),g=gauss(12345),x0=1.5,n=20000;
 for(const t of [10,100,400]){
  let s=0,s2=0;
  for(let k=0;k<n;k++){let x=x0;for(let u=1;u<=t;u++)x=Math.sqrt(1-beta[u])*x+Math.sqrt(beta[u])*g();s+=x;s2+=x*x;}
  const m=s/n,v=s2/n-m*m,sd=Math.sqrt(1-alphaBar[t]);
  close(m,Math.sqrt(alphaBar[t])*x0,4*sd/Math.sqrt(n));
  close(v,1-alphaBar[t],4*(1-alphaBar[t])*Math.sqrt(2/n));
 }
});
test('worked example: ᾱ = 0.36, x₀ = 2, ε = −0.5 give x_t = 0.8; β = (0.1, 0.2) give ᾱ₂ = 0.72',()=>{
 close(noised({x0:[2],eps:[-0.5]},0.36)[0],0.8,1e-15);
 const s=schedule(2,0.1,0.2);close(s.alphaBar[2],0.72,1e-15);close(1-s.alphaBar[2],0.8*0.1+0.2,1e-15);
 close(snr(0.36),0.5625,1e-15);
});
test('the marginal density integrates to 1, matches the data at t = 0 and approaches N(0, 1) as ᾱ → 0',()=>{
 const integrate=(f,a,b,n=20000)=>{const h=(b-a)/n;let s=f(a)+f(b);for(let i=1;i<n;i++)s+=(i%2?4:2)*f(a+i*h);return s*h/3;};
 for(const ab of [1,0.9,0.5,0.1,1e-4])close(integrate(x=>marginal(x,ab),-15,15),1,1e-10);
 const data=x=>MODES.reduce((s,m)=>s+m.w*Math.exp(-0.5*((x-m.mean)/m.sd)**2)/(m.sd*Math.sqrt(2*Math.PI)),0);
 for(const x of [-2.5,-2,0,1.5,3])close(marginal(x,1),data(x),1e-15);
 for(const x of [-2,0,1])close(marginal(x,1e-10),Math.exp(-x*x/2)/Math.sqrt(2*Math.PI),1e-5);
});
test('the noised samples have the moments of the marginal, and the histogram counts every sample',()=>{
 const d=sample(3,40000),mu=MODES.reduce((s,m)=>s+m.w*m.mean,0),v0=MODES.reduce((s,m)=>s+m.w*(m.sd**2+m.mean**2),0)-mu*mu;
 for(const ab of [1,0.6,0.2,0.01]){
  const x=noised(d,ab),n=x.length,m=x.reduce((a,b)=>a+b,0)/n,v=x.reduce((a,b)=>a+(b-m)**2,0)/n,V=ab*v0+1-ab;
  close(m,Math.sqrt(ab)*mu,4*Math.sqrt(V/n));close(v,V,0.05*V);
  const h=histogram(x,-50,50,200);assert.equal(h.reduce((a,b)=>a+b.count,0),n);
  close(h.reduce((a,b)=>a+b.density*(b.hi-b.lo),0),1,1e-12);
 }
 assert.deepEqual(sample(4,20),sample(4,20));
});
test('the score is the derivative of the log marginal',()=>{
 for(const ab of [0.95,0.5,0.05])for(const x of [-2.2,-0.3,0.9,2.5]){const h=1e-5;close(score(x,ab),(Math.log(marginal(x+h,ab))-Math.log(marginal(x-h,ab)))/(2*h),1e-6);}
});
