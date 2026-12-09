// Randomized smoothing: Φ against numerical integration of the normal density, Φ⁻¹ against published quantiles,
// the certified radius against the smoothed probability of the worst-case half-line computed by integration, and the
// Monte Carlo count against a direct recount of the same seeded draws.
import test from 'node:test';
import assert from 'node:assert/strict';
import {normCdf,normInv,certifiedRadius,certifiedRadius2,l1Radius,hoeffdingLower,threshold,figure} from '../site/lessons/certified-defenses-model.mjs';
import {uniform,normal} from '../site/lessons/rng.mjs';

const close=(a,b,tol)=>assert.ok(Math.abs(a-b)<=tol,`${a} vs ${b}`);
/** ∫ from a to b of the standard normal density, composite Simpson's rule. */
function integrate(a,b,m=20000){
 const h=(b-a)/m,f=x=>Math.exp(-x*x/2)/Math.sqrt(2*Math.PI);let s=f(a)+f(b);
 for(let i=1;i<m;i++)s+=(i%2?4:2)*f(a+i*h);
 return s*h/3;
}
/** Φ(x) by integration from −12 (the mass below −12 is under 1e-32). */
const cdf=x=>integrate(-12,x);

test('Φ matches numerical integration of the normal density',()=>{
 for(const x of [-5,-3,-1.5,-0.2,0,0.7,1,2,3.5])close(normCdf(x),cdf(x),1e-12);
 close(normCdf(1),0.8413447460685429,1e-14);
});
test('Φ⁻¹ matches known quantiles of the standard normal',()=>{
 close(normInv(0.8413),1.0000,1e-3);
 close(normInv(0.8413),0.99981509,1e-7);
 close(normInv(0.975),1.959963984540054,1e-12);
 close(normInv(0.9),1.2815515655446004,1e-12);
 close(normInv(0.99),2.3263478740408408,1e-12);
 close(normInv(0.95),1.6448536269514722,1e-12);
 close(normInv(0.5),0,1e-15);
 close(normInv(0.001),-3.090232306167813,1e-11);
 close(normInv(1e-6),-4.753424308822899,1e-10);
 assert.equal(normInv(0),-Infinity);assert.equal(normInv(1),Infinity);
});
test('Φ⁻¹ inverts the integrated Φ across the range, tails included',()=>{
 for(const p of [1e-9,1e-4,0.01,0.02425,0.1,0.3,0.6,0.84,0.97575,0.995,0.9999])close(cdf(normInv(p)),p,Math.min(1e-11,1e-6*p));
});
test('practice: σ = 0.5 and p_A = 0.8413 certify an ℓ2 radius of 0.5 (within 0.001)',()=>{
 close(certifiedRadius(0.5,0.8413),0.5,0.001);
 assert.equal(certifiedRadius(0.5,0.5),null);assert.equal(certifiedRadius(0.5,0.4),null);
});
test('the smoothed probability of the worst-case half-line is ½ exactly at distance R, above ½ before it',()=>{
 for(const [sigma,pA] of [[0.5,0.8413],[0.25,0.975],[1,0.6],[0.8,0.99]]){
  const t=threshold(sigma,pA),R=certifiedRadius(sigma,pA);
  // P(x + ε ≤ t) for ε ∼ N(0, σ²), by integrating the density of ε/σ up to (t − x)/σ.
  const smoothed=x=>cdf((t-x)/sigma);
  close(smoothed(0),pA,1e-9);
  close(smoothed(R),0.5,1e-9);
  assert.ok(smoothed(0.99*R)>0.5&&smoothed(1.01*R)<0.5);
 }
});
test('worked example numbers',()=>{
 close(certifiedRadius(0.25,0.975),0.48999,1e-5);
 close(certifiedRadius2(1,0.9,0.05),0.5*(1.2815515655446004+1.6448536269514722),1e-12);
 close(certifiedRadius2(1,0.9,0.05),1.4632,1e-4);
 const low=hoeffdingLower(900,1000,0.001);
 close(low,0.9-Math.sqrt(Math.log(1000)/2000),1e-15);close(low,0.8412,1e-4);
 close(certifiedRadius(0.25,low),0.250,1e-3);
 close(certifiedRadius(0.25,0.9),0.320,1e-3);
 close(l1Radius(0.5,0.9),0.4,1e-12);
});
test('uniform noise in one dimension: the smoothed probability of the worst-case half-line falls to ½ at λ(2p_A − 1)',()=>{
 for(const [lambda,pA] of [[0.5,0.9],[1,0.7]]){
  const t=-lambda+2*lambda*pA,smoothed=x=>Math.min(1,Math.max(0,(t-x+lambda)/(2*lambda)));
  close(smoothed(0),pA,1e-12);close(smoothed(l1Radius(lambda,pA)),0.5,1e-12);
 }
});
test('the Monte Carlo certificate recounts the same seeded draws',()=>{
 for(const seed of [1,2,7]){
  const r=figure(0.5,0.84,{seed,n:1000}),z=normal(uniform(seed)),t=0.5*normInv(0.84);let k=0;
  for(let i=0;i<1000;i++)if(0.5*z()<=t)k++;
  assert.equal(r.hits,k);
  close(r.pLow,k/1000-Math.sqrt(Math.log(1000)/2000),1e-12);
  assert.ok(Math.abs(r.pHat-0.84)<0.05);
  assert.ok(r.Rmc===null||r.Rmc<r.R+0.2);
 }
});
