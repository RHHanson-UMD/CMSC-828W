// The exact log marginal likelihood of Bayesian linear regression against two independent computations: the identity
// log p(y) = log p(y | w) + log p(w) − log p(w | y), which holds at every w and uses only K × K matrices, and a direct
// determinant and solve of the n × n covariance by Gaussian elimination; a one-point case by hand; the Legendre basis
// against its closed forms; the effective number of parameters against eigenvalues; the Occam peak of the evidence;
// the posterior predictive average (the practice question) and the worked example.
import test from 'node:test';
import assert from 'node:assert/strict';
import {posteriorPredictive,modelPosterior,legendre,design,logEvidence,posterior,predict,dataset,model} from '../site/lessons/bayesian-dl-model.mjs';

const close=(a,b,tol)=>assert.ok(Math.abs(a-b)<=tol,`${a} vs ${b}`);
/** Determinant and solution of A x = b by Gaussian elimination with partial pivoting. */
function eliminate(A,b){
 const n=A.length,M=A.map((r,i)=>[...r,b[i]]);let det=1;
 for(let c=0;c<n;c++){
  let p=c;for(let r=c+1;r<n;r++)if(Math.abs(M[r][c])>Math.abs(M[p][c]))p=r;
  if(p!==c){[M[c],M[p]]=[M[p],M[c]];det=-det;}
  det*=M[c][c];
  for(let r=c+1;r<n;r++){const f=M[r][c]/M[c][c];for(let k=c;k<=n;k++)M[r][k]-=f*M[c][k];}
 }
 const x=new Array(n);for(let i=n-1;i>=0;i--){let s=M[i][n];for(let k=i+1;k<n;k++)s-=M[i][k]*x[k];x[i]=s/M[i][i];}
 return {det,x};
}
const logGauss1=(v,mean,variance)=>-0.5*Math.log(2*Math.PI*variance)-(v-mean)**2/(2*variance);

test('practice: posterior weights 0.7 and 0.3 with predictions 0.9 and 0.4 average to 0.75',()=>{
 close(posteriorPredictive([0.7,0.3],[0.9,0.4]),0.75,1e-12);
 close(posteriorPredictive([7,3],[0.9,0.4]),0.75,1e-12);
});

test('the Legendre basis matches its closed forms',()=>{
 for(const x of [-1,-0.3,0.2,0.9]){
  const P=legendre(x,5);
  close(P[2],(3*x*x-1)/2,1e-14);close(P[3],(5*x**3-3*x)/2,1e-14);close(P[4],(35*x**4-30*x*x+3)/8,1e-14);
 }
 assert.equal(legendre(0.5,1).length,1);
});

test('one data point, one basis function: log N(y | 0, σ² + s²φ²) by hand',()=>{
 const phi=0.7,y=1.3,sigma=0.5,s=2;
 close(logEvidence([[phi]],[y],sigma,s).total,logGauss1(y,0,sigma**2+s**2*phi**2),1e-13);
});

test('the evidence equals log p(y | w) + log p(w) − log p(w | y) at any w, using only K × K matrices',()=>{
 const {xs,ys}=dataset({seed:4}),sigma=0.25;
 for(const [K,s] of [[1,1],[3,0.5],[6,2],[10,1]]){
  const Phi=design(xs,K),{total}=logEvidence(Phi,ys,sigma,s);
  // Posterior precision A and mean m, built and solved here by elimination.
  const A=Array.from({length:K},(_,i)=>Array.from({length:K},(_,j)=>Phi.reduce((t,r)=>t+r[i]*r[j],0)/sigma**2+(i===j?1/s**2:0)));
  const rhs=Array.from({length:K},(_,i)=>Phi.reduce((t,r,n)=>t+r[i]*ys[n],0)/sigma**2),{det,x:m}=eliminate(A,rhs);
  for(const w of [new Array(K).fill(0),m,m.map((v,i)=>v+0.3*(i%2?1:-1))]){
   const lik=ys.reduce((t,y,n)=>t+logGauss1(y,Phi[n].reduce((a,v,k)=>a+v*w[k],0),sigma**2),0);
   const prior=w.reduce((t,v)=>t+logGauss1(v,0,s**2),0);
   const d=w.map((v,i)=>v-m[i]),quad=d.reduce((t,v,i)=>t+v*A[i].reduce((a,u,j)=>a+u*d[j],0),0);
   const post=0.5*Math.log(det)-0.5*K*Math.log(2*Math.PI)-0.5*quad;
   close(total,lik+prior-post,1e-8);
  }
 }
});

test('the evidence equals a direct determinant and solve of C = σ²I + s²ΦΦᵀ',()=>{
 const {xs,ys}=dataset({seed:2,n:10}),sigma=0.3,s=1.5,Phi=design(xs,4),n=ys.length;
 const C=Phi.map((r,i)=>Phi.map((q,j)=>s*s*r.reduce((a,v,k)=>a+v*q[k],0)+(i===j?sigma**2:0)));
 const {det,x}=eliminate(C,ys),quad=ys.reduce((t,v,i)=>t+v*x[i],0);
 const e=logEvidence(Phi,ys,sigma,s);
 close(e.total,-0.5*quad-0.5*Math.log(det)-0.5*n*Math.log(2*Math.PI),1e-9);
 close(e.fit,-0.5*quad,1e-9);close(e.complexity,-0.5*Math.log(det),1e-9);
});

test('the effective number of parameters is Σ λ/(λ + 1/s²) over the eigenvalues of ΦᵀΦ/σ²',()=>{
 const {xs,ys}=dataset({seed:3}),sigma=0.25,s=0.4,Phi=design(xs,2);
 const a=Phi.reduce((t,r)=>t+r[0]*r[0],0)/sigma**2,b=Phi.reduce((t,r)=>t+r[0]*r[1],0)/sigma**2,c=Phi.reduce((t,r)=>t+r[1]*r[1],0)/sigma**2;
 const mid=(a+c)/2,rad=Math.sqrt(((a-c)/2)**2+b*b),lams=[mid+rad,mid-rad];
 close(posterior(Phi,ys,sigma,s).gamma,lams.reduce((t,l)=>t+l/(l+1/s**2),0),1e-10);
 // γ lies between 0 and K and grows as the prior widens.
 const g=[0.05,0.5,5].map(v=>posterior(design(xs,6),ys,sigma,v).gamma);
 assert.ok(g[0]>0&&g[0]<g[1]&&g[1]<g[2]&&g[2]<6,String(g));
});

test('the predictive standard deviation includes the noise, and the evidence peaks at a moderate basis count',()=>{
 const r=model();
 for(const b of r.band)assert.ok(b.sd>=r.sigma);
 assert.ok(r.best>1&&r.best<r.curve.length,`best K = ${r.best}`);
 assert.ok(r.curve.at(-1)<r.curve[r.best-1]-3,'twelve basis functions fit no better per unit of evidence');
 assert.deepEqual(model({seed:5}),model({seed:5}));
 const p=posterior(design(r.xs,3),r.ys,r.sigma,1);close(predict(p,0.2,3,r.sigma).mean,legendre(0.2,3).reduce((t,v,i)=>t+v*p.m[i],0),1e-14);
});

test('worked example: log evidences −10 and −11 with equal priors, predictions 0.9 and 0.2',()=>{
 const w=modelPosterior([-10,-11]);
 close(w[0],1/(1+Math.exp(-1)),1e-12);close(w[0],0.7311,1e-4);close(w[1],0.2689,1e-4);
 close(posteriorPredictive(w,[0.9,0.2]),0.7118,1e-4);
});
