// FedAvg: the data-size-weighted average (the practice question); with one local step a round equals a full-batch
// gradient step on the weighted objective, computed here from the clients' gradients directly; the fixed point against
// long runs of rounds; the E = 1 fixed point is the global optimum; drift grows with the number of local steps and
// tends to the weighted mean of the clients' optima; and the scalar worked example.
import test from 'node:test';
import assert from 'node:assert/strict';
import {CLIENTS,fedAvg,localSteps,round,globalOptimum,fixedPoint,figure,grad,loss} from '../site/lessons/federated-learning-model.mjs';

const close=(a,b,tol)=>assert.ok(Math.abs(a-b)<=tol,`${a} vs ${b}`);
const closeV=(a,b,tol)=>a.forEach((x,i)=>close(x,b[i],tol));

test('practice: clients with 100 and 300 samples sending 1.0 and 2.0 average to 1.75',()=>{
 close(fedAvg([1,2],[100,300]),1.75,1e-12);
 closeV(fedAvg([[1,0],[2,4]],[100,300]),[1.75,3],1e-12);
});

test('with one local step, a FedAvg round is one full-batch gradient step on F = Σ p_k F_k',()=>{
 for(const p of [[0.5,0.5],[0.2,0.8],[0.9,0.1]])for(const theta of [[0,0],[-2.5,-2.5],[1,2]])for(const eta of [0.05,0.2]){
  // ∇F(θ) by central differences of F, independent of the model's gradient.
  const F=t=>CLIENTS.reduce((s,cl,k)=>s+p[k]*loss(cl,t),0),h=1e-6;
  const g=[(F([theta[0]+h,theta[1]])-F([theta[0]-h,theta[1]]))/(2*h),(F([theta[0],theta[1]+h])-F([theta[0],theta[1]-h]))/(2*h)];
  closeV(round(theta,p,1,eta).next,[theta[0]-eta*g[0],theta[1]-eta*g[1]],1e-7);
 }
});

test('the fixed point matches many rounds, and with E = 1 it is the minimizer of F',()=>{
 for(const p of [[0.5,0.5],[0.3,0.7]])for(const E of [1,3,10]){
  let t=[-2.5,-2.5];for(let r=0;r<3000;r++)t=round(t,p,E,0.2).next;
  closeV(fixedPoint(p,E,0.2),t,1e-9);
 }
 for(const p of [[0.5,0.5],[0.25,0.75]]){
  const star=globalOptimum(p),F=t=>CLIENTS.reduce((s,cl,k)=>s+p[k]*loss(cl,t),0);
  closeV(fixedPoint(p,1,0.2),star,1e-12);
  // The gradient of F vanishes at the optimum, and nearby points have larger F.
  const g=CLIENTS.reduce((s,cl,k)=>{const gk=grad(cl,star);return [s[0]+p[k]*gk[0],s[1]+p[k]*gk[1]];},[0,0]);
  closeV(g,[0,0],1e-12);
  for(const d of [[0.01,0],[0,0.01],[-0.01,0.01]])assert.ok(F([star[0]+d[0],star[1]+d[1]])>F(star));
 }
});

test('client drift grows with the number of local steps and approaches the weighted mean of the client optima',()=>{
 for(const share of [0.5,0.3]){
  let prev=-1;
  for(let E=1;E<=60;E++){const d=figure({E,share}).drift;assert.ok(d>=prev-1e-12,`E=${E}`);prev=d;}
  assert.ok(figure({E:1,share}).drift<1e-12);
  assert.ok(figure({E:10,share}).drift>0.3);
  const p=[share,1-share],mean=[p[0]*CLIENTS[0].c[0]+p[1]*CLIENTS[1].c[0],p[0]*CLIENTS[0].c[1]+p[1]*CLIENTS[1].c[1]];
  closeV(fixedPoint(p,400,0.2),mean,1e-9);
 }
 // Local steps move each client toward its own optimum.
 const path=localSteps(CLIENTS[0],[0,0],20,0.2),c=CLIENTS[0].c,dist=t=>Math.hypot(t[0]-c[0],t[1]-c[1]);
 for(let i=1;i<path.length;i++)assert.ok(dist(path[i])<dist(path[i-1]));
 assert.deepEqual(figure({E:4}),figure({E:4}));
});

test('worked example: scalar clients 2(θ − 0)² and ½(θ − 4)² with 200 and 600 samples, η = 0.2, from θ = 0',()=>{
 const clients=[{c:[0,0],A:[[4,0],[0,4]]},{c:[4,0],A:[[1,0],[0,1]]}],p=[0.25,0.75];
 close(fedAvg([0,0.8],[200,600]),0.6,1e-12);
 close(round([0,0],p,1,0.2,clients).next[0],0.6,1e-12);
 close(round([0,0],p,2,0.2,clients).next[0],1.08,1e-12);
 close(globalOptimum(p,clients)[0],12/7,1e-12);
 close(fixedPoint(p,1,0.2,clients)[0],12/7,1e-12);
 close(fixedPoint(p,2,0.2,clients)[0],1.08/0.51,1e-12);
 close(fixedPoint(p,500,0.2,clients)[0],3,1e-9);
});
