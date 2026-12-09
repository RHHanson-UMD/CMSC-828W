// Bayesian linear regression on a seeded 1-D data set with K Legendre basis functions. Prior w ~ N(0, s²I), Gaussian
// noise of known variance σ², so the marginal likelihood is exact: y ~ N(0, C) with C = σ²I + s²ΦΦᵀ, and
// log p(y) = −½ yᵀC⁻¹y − ½ log det C − (n/2) log 2π. The posterior over w is N(m, A⁻¹) with A = ΦᵀΦ/σ² + I/s² and
// m = A⁻¹Φᵀy/σ². Also the posterior predictive average of a discrete posterior. Seeded, pure, no DOM.
import {uniform,normal} from './rng.mjs';

/** Posterior predictive of a discrete posterior: Σ_m p(m | D) p(y | x, m), with the weights normalized to sum to 1. */
export function posteriorPredictive(weights,predictions){
 const total=weights.reduce((s,w)=>s+w,0);
 return weights.reduce((s,w,i)=>s+w*predictions[i],0)/total;
}
/** Posterior weights of models with log marginal likelihoods `logEvidence` and prior weights `prior` (default equal). */
export function modelPosterior(logEvidence,prior=logEvidence.map(()=>1)){
 const top=Math.max(...logEvidence),u=logEvidence.map((l,i)=>prior[i]*Math.exp(l-top)),s=u.reduce((a,b)=>a+b,0);
 return u.map(v=>v/s);
}

/** The first K Legendre polynomials P₀ … P_{K−1} at x, by the three-term recurrence. */
export function legendre(x,K){
 const P=[1,x];
 for(let k=2;k<K;k++)P.push(((2*k-1)*x*P[k-1]-(k-1)*P[k-2])/k);
 return P.slice(0,K);
}
export const design=(xs,K)=>xs.map(x=>legendre(x,K));

/** Lower-triangular Cholesky factor of a symmetric positive definite matrix. */
export function cholesky(S){
 const n=S.length,L=S.map(()=>new Array(n).fill(0));
 for(let i=0;i<n;i++)for(let j=0;j<=i;j++){
  let s=S[i][j];for(let m=0;m<j;m++)s-=L[i][m]*L[j][m];
  L[i][j]=i===j?Math.sqrt(s):s/L[j][j];
 }
 return L;
}
/** Solves (LLᵀ) x = b given the Cholesky factor L. */
export function cholSolve(L,b){
 const n=L.length,y=new Array(n),x=new Array(n);
 for(let i=0;i<n;i++){let s=b[i];for(let m=0;m<i;m++)s-=L[i][m]*y[m];y[i]=s/L[i][i];}
 for(let i=n-1;i>=0;i--){let s=y[i];for(let m=i+1;m<n;m++)s-=L[m][i]*x[m];x[i]=s/L[i][i];}
 return x;
}

/** The exact log marginal likelihood log N(y | 0, σ²I + s²ΦΦᵀ), split into its data-fit and complexity terms. */
export function logEvidence(Phi,y,sigma,s){
 const n=y.length,C=Phi.map((r,i)=>Phi.map((q,j)=>s*s*r.reduce((a,v,k)=>a+v*q[k],0)+(i===j?sigma*sigma:0)));
 const L=cholesky(C),a=cholSolve(L,y);
 const fit=-0.5*y.reduce((t,v,i)=>t+v*a[i],0),complexity=-L.reduce((t,r,i)=>t+Math.log(r[i]),0),constant=-0.5*n*Math.log(2*Math.PI);
 return {total:fit+complexity+constant,fit,complexity,constant};
}

/** Posterior N(m, A⁻¹) over the weights, A = ΦᵀΦ/σ² + I/s², and the effective number of parameters
 *  γ = Σᵢ λᵢ/(λᵢ + 1/s²) over the eigenvalues λᵢ of ΦᵀΦ/σ², computed as K − tr(A⁻¹)/s². */
export function posterior(Phi,y,sigma,s){
 const K=Phi[0].length,A=Array.from({length:K},(_,i)=>Array.from({length:K},(_,j)=>Phi.reduce((t,r)=>t+r[i]*r[j],0)/sigma**2+(i===j?1/s**2:0)));
 const L=cholesky(A),m=cholSolve(L,Array.from({length:K},(_,i)=>Phi.reduce((t,r,n)=>t+r[i]*y[n],0)/sigma**2));
 const cov=Array.from({length:K},(_,j)=>cholSolve(L,Array.from({length:K},(_,i)=>i===j?1:0)));
 const gamma=K-cov.reduce((t,c,i)=>t+c[i],0)/s**2;
 return {m,cov,gamma};
}
/** Posterior predictive mean and standard deviation of y at x (noise included). */
export function predict(post,x,K,sigma){
 const f=legendre(x,K),mean=f.reduce((t,v,i)=>t+v*post.m[i],0);
 const v=f.reduce((t,a,i)=>t+a*f.reduce((u,b,j)=>u+post.cov[i][j]*b,0),0);
 return {mean,sd:Math.sqrt(sigma*sigma+v)};
}

/** The smooth function behind the synthetic data. */
export const truth=x=>Math.sin(2.4*x)+0.4*x*x;
export const DEFAULTS={n:24,sigma:0.25,s:1,K:5,maxK:12};

/** Seeded data: n inputs uniform on [−1, 1] and noisy targets. */
export function dataset({n=DEFAULTS.n,sigma=DEFAULTS.sigma,seed=1}={}){
 const u=uniform(seed),z=normal(uniform(seed+101));
 const xs=Array.from({length:n},()=>2*u()-1).sort((a,b)=>a-b);
 return {xs,ys:xs.map(x=>truth(x)+sigma*z())};
}

/** Everything the figure shows for basis count K and prior standard deviation s. */
export function model({K=DEFAULTS.K,s=DEFAULTS.s,sigma=DEFAULTS.sigma,seed=1,maxK=DEFAULTS.maxK,grid=81}={}){
 const {xs,ys}=dataset({sigma,seed});
 const curve=Array.from({length:maxK},(_,i)=>logEvidence(design(xs,i+1),ys,sigma,s).total);
 const ev=logEvidence(design(xs,K),ys,sigma,s),post=posterior(design(xs,K),ys,sigma,s);
 const gx=Array.from({length:grid},(_,i)=>-1+2*i/(grid-1)),band=gx.map(x=>({x,...predict(post,x,K,sigma)}));
 const best=curve.indexOf(Math.max(...curve))+1;
 return {xs,ys,curve,evidence:ev,gamma:post.gamma,band,best,K,s,sigma};
}
