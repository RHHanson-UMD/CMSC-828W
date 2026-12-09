// The Gaussian KL against numerical integration of q log(q/p), the reconstruction term and the evidence against
// numerical integration over z, the identity log p(x) = ELBO + KL(q ‖ p(z | x)), the β-weighted maximizer against a
// grid search, and the seeded Monte Carlo ELBO against the closed form.
import test from 'node:test';
import assert from 'node:assert/strict';
import {S2,klStd,reconstruction,elbo,logEvidence,posterior,gap,bestEncoder,mcElbo} from '../site/lessons/vaes-model.mjs';

const close=(a,b,tol)=>assert.ok(Math.abs(a-b)<=tol,`${a} vs ${b}`);
const pdf=(z,m,s)=>Math.exp(-0.5*((z-m)/s)**2)/(s*Math.sqrt(2*Math.PI));
/** ∫ f over [m − 12s, m + 12s] by composite Simpson's rule. */
function around(f,m,s,n=20000){
 const a=m-12*s,b=m+12*s,h=(b-a)/n;let t=f(a)+f(b);
 for(let i=1;i<n;i++)t+=(i%2?4:2)*f(a+i*h);
 return t*h/3;
}
/** KL(N(m, s²) ‖ N(m2, s2²)) as ∫ q (log q − log p), by integration. */
const klNumeric=(m,s,m2,s2)=>around(z=>{const q=pdf(z,m,s);return q>0?q*(Math.log(q)-Math.log(pdf(z,m2,s2))):0;},m,s);

test('practice: KL(N(1, 1) ‖ N(0, 1)) = 0.5',()=>{
 close(klStd(1,1),0.5,1e-15);
 close(klNumeric(1,1,0,1),0.5,1e-9);
});
test('the closed-form Gaussian KL matches numerical integration',()=>{
 for(const [m,s] of [[0,1],[0.6,0.8],[-1.3,0.3],[2,1.7],[0.1,0.05]])close(klStd(m,s),klNumeric(m,s,0,1),1e-8);
 assert.equal(klStd(0,1),0);
});
test('worked example: μ = 0.6 and σ = 0.8 give KL = −ln 0.8 ≈ 0.2231',()=>{
 close(klStd(0.6,0.8),-Math.log(0.8),1e-15);
 close(klStd(0.6,0.8),0.2231,1e-4);
});
test('reconstruction term and evidence match integration over z',()=>{
 for(const [x,m,s] of [[1.5,0,1],[2,1,Math.sqrt(0.5)],[-0.7,0.4,0.25]]){
  close(reconstruction(x,m,s),around(z=>pdf(z,m,s)*Math.log(pdf(x,z,Math.sqrt(S2))),m,s),1e-9);
  close(logEvidence(x),Math.log(around(z=>pdf(x,z,Math.sqrt(S2))*pdf(z,0,1),0,1)),1e-10);
 }
});
test('log p(x) = ELBO + KL(q ‖ p(z | x)), with the posterior gap computed by integration',()=>{
 for(const [x,m,s] of [[1.5,0,1],[1.5,0.75,0.7],[-2,0.3,1.4],[0.4,-1,0.2]]){
  const p=posterior(x);
  close(gap(x,m,s),klNumeric(m,s,p.mean,p.sd),1e-8);
  close(elbo(x,m,s)+gap(x,m,s),logEvidence(x),1e-12);
  assert.ok(elbo(x,m,s)<=logEvidence(x)+1e-15);
 }
});
test('worked example: x = 2 with q equal to the posterior N(1, 0.5) makes the bound tight',()=>{
 const p=posterior(2);close(p.mean,1,1e-15);close(p.sd**2,0.5,1e-15);
 close(klStd(1,Math.sqrt(0.5)),0.5*(0.5+Math.log(2)),1e-15);close(klStd(1,Math.sqrt(0.5)),0.5966,1e-4);
 close(reconstruction(2,1,Math.sqrt(0.5)),-0.5*Math.log(2*Math.PI)-0.75,1e-15);close(reconstruction(2,1,Math.sqrt(0.5)),-1.6689,1e-4);
 close(elbo(2,1,Math.sqrt(0.5)),-2.2655,1e-4);
 close(logEvidence(2),-0.5*Math.log(4*Math.PI)-1,1e-15);close(logEvidence(2),-2.2655,1e-4);
 close(gap(2,1,Math.sqrt(0.5)),0,1e-15);
});
test('the β-weighted maximizer agrees with a grid search, and β = 1 recovers the posterior',()=>{
 for(const [x,beta] of [[1.5,1],[1.5,4],[-2,0.25],[0.8,2]]){
  let best=-Infinity,arg=null;
  for(let i=-400;i<=400;i++)for(let j=1;j<=300;j++){const m=i/100,s=j/100,v=elbo(x,m,s,beta);if(v>best){best=v;arg=[m,s];}}
  const e=bestEncoder(x,beta);
  close(e.mu,arg[0],0.006);close(e.sigma,arg[1],0.006);
  assert.ok(elbo(x,e.mu,e.sigma,beta)>=best-1e-12);
 }
 const e=bestEncoder(1.5,1),p=posterior(1.5);close(e.mu,p.mean,1e-15);close(e.sigma,p.sd,1e-15);
});
test('the reparameterized Monte Carlo ELBO is unbiased for the closed form and seeded',()=>{
 for(const [x,m,s] of [[1.5,0,1],[1.5,0.75,0.7],[-1,0.5,0.3]]){
  const r=mcElbo(x,m,s,20000,7);close(r.value,elbo(x,m,s),4*r.se+1e-12);
 }
 const p=posterior(1.5),r=mcElbo(1.5,p.mean,p.sd,50,3);
 close(r.value,logEvidence(1.5),1e-12);close(r.se,0,1e-12);
 assert.deepEqual(mcElbo(1,0.2,0.9,40,5),mcElbo(1,0.2,0.9,40,5));
});
test('worked example: widening q to N(1, 1) at x = 2 lowers the ELBO by the gap 0.1534',()=>{
 close(klStd(1,1),0.5,1e-15);close(reconstruction(2,1,1),-0.5*Math.log(2*Math.PI)-1,1e-15);
 close(elbo(2,1,1),-2.4189,1e-4);close(gap(2,1,1),0.5*(1-Math.log(2)),1e-15);close(gap(2,1,1),0.1534,1e-4);
});
