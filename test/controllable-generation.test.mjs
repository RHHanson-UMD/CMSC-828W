// The ratio rule against the Bayes classifier built from the two densities, for balanced and unbalanced classes; the
// Gaussian log ratio against its densities; the logistic fit against the true coefficients and a zero log-likelihood
// gradient; and importance weighting against numerical integration.
import test from 'node:test';
import assert from 'node:assert/strict';
import {ratioFromD,trueLogRatio,trueCoefficients,samples,fitLogistic,logOdds,fittedLogRatio,importanceMean} from '../site/lessons/controllable-generation-model.mjs';

const close=(a,b,tol)=>assert.ok(Math.abs(a-b)<=tol,`${a} vs ${b}`);
const density=(x,m,s)=>Math.exp(-((x-m)**2)/(2*s*s))/(s*Math.sqrt(2*Math.PI));

test('practice: a balanced classifier with D = 0.8 implies the density ratio 4',()=>{
 close(ratioFromD(0.8),4,1e-12);close(0.8/(1-0.8),4,1e-12);
});
test('the ratio rule inverts the Bayes classifier, with the prior correction for unbalanced classes',()=>{
 for(const pi of [0.5,0.25,0.8])for(const x of [-1,0.3,2]){
  const p=density(x,1,0.7),q=density(x,0,1),D=pi*p/(pi*p+(1-pi)*q);
  close(ratioFromD(D,pi),p/q,1e-12*Math.max(1,p/q));
  if(pi!==0.5)assert.ok(Math.abs(D/(1-D)-p/q)>1e-3,'without the correction the estimate is off');
 }
});
test('worked example: D = 0.6 gives 1.5 balanced and 4.5 when q supplies three times as many samples',()=>{
 close(ratioFromD(0.6),1.5,1e-12);close(ratioFromD(0.6,0.25),4.5,1e-12);
 // p = N(1, 1), q = N(0, 1): log r = x − ½; at x = 1.5 the Bayes D is σ(1) and r = e.
 close(trueLogRatio(1.5,1,1),1,1e-15);
 const D=density(1.5,1,1)/(density(1.5,1,1)+density(1.5,0,1));close(D,1/(1+Math.exp(-1)),1e-12);close(D,0.7311,1e-4);
 close(ratioFromD(D),Math.E,1e-12);
});
test('the Gaussian log ratio equals the log of the density quotient and its quadratic coefficients',()=>{
 for(const [m,s] of [[1,1],[2,0.6],[-0.5,1.4]])for(const x of [-2,0,0.7,3]){
  close(trueLogRatio(x,m,s),Math.log(density(x,m,s)/density(x,0,1)),1e-12);
  const c=trueCoefficients(m,s);close(c[0]+c[1]*x+c[2]*x*x,trueLogRatio(x,m,s),1e-12);
 }
});
test('the logistic fit is a stationary point of the likelihood and recovers the true log ratio',()=>{
 for(const [m,s,nP,nQ] of [[1,1,20000,20000],[1.5,0.7,10000,30000],[0.5,1.3,25000,25000]]){
  const d=samples(11,nP,nQ,m,s),w=fitLogistic(d,0);
  const g=[0,0,0];
  for(const [xs,y] of [[d.xp,1],[d.xq,0]])for(const x of xs){const p=1/(1+Math.exp(-logOdds(w,x)));g[0]+=y-p;g[1]+=(y-p)*x;g[2]+=(y-p)*x*x;}
  for(const v of g)close(v/(nP+nQ),0,1e-9);
  for(const x of [-1,0,m,1.5])close(fittedLogRatio(w,x,nP,nQ),trueLogRatio(x,m,s),0.08);
  // Without the prior correction the log-odds differ from the log ratio by log(nP/nQ).
  close(logOdds(w,0.3)-fittedLogRatio(w,0.3,nP,nQ),Math.log(nP/nQ),1e-12);
 }
});
test('importance weighting: E_q[x·r(x)] = E_p[x] by integration, and the weighted sample mean approaches it',()=>{
 const integrate=(f,a,b,n=20000)=>{const h=(b-a)/n;let s=f(a)+f(b);for(let i=1;i<n;i++)s+=(i%2?4:2)*f(a+i*h);return s*h/3;};
 close(integrate(x=>x*density(x,0,1)*Math.exp(trueLogRatio(x,1,1)),-15,15),1,1e-10);
 close(integrate(x=>x*Math.exp(x-0.5)*density(x,0,1),-15,15),1,1e-10);
 const d=samples(5,10,40000,1.2,0.8),r=importanceMean(d.xq,x=>trueLogRatio(x,1.2,0.8));
 close(r.mean,1.2,0.05);assert.ok(r.ess>1000&&r.ess<40000);
 assert.deepEqual(samples(2,5,5,1,1),samples(2,5,5,1,1));
});
