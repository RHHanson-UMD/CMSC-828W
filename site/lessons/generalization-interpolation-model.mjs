// Double descent with random features. Synthetic seeded data: inputs x ∈ ℝ^d with independent standard normal
// entries, targets y = x·β/√d + noise. The model has p random ReLU features φ_j(x) = max(0, v_j·x/√d) and is fitted
// by minimum-norm least squares. Pure, no DOM.
import {uniform,normal} from './rng.mjs';

export const DIM=10,TRAIN=50,TEST=400;

/** Solves A z = b by elimination with partial pivoting (A square, copied). */
export function solve(A,b){
 const n=A.length,M=A.map((row,i)=>[...row,b[i]]);
 for(let c=0;c<n;c++){
  let p=c;for(let r=c+1;r<n;r++)if(Math.abs(M[r][c])>Math.abs(M[p][c]))p=r;
  [M[c],M[p]]=[M[p],M[c]];
  if(M[c][c]===0)throw new RangeError('singular system');
  for(let r=c+1;r<n;r++){const k=M[r][c]/M[c][c];if(k)for(let j=c;j<=n;j++)M[r][j]-=k*M[c][j];}
 }
 const z=new Array(n).fill(0);
 for(let r=n-1;r>=0;r--){let s=M[r][n];for(let j=r+1;j<n;j++)s-=M[r][j]*z[j];z[r]=s/M[r][r];}
 return z;
}

/** Minimum-norm least squares a = Φ⁺y for an n × p matrix Φ (rows are examples). If p ≤ n and Φ has full column rank
 *  this is the least-squares solution of ΦᵀΦa = Φᵀy; if p > n it is the interpolating solution a = Φᵀ(ΦΦᵀ)⁻¹y,
 *  the one with the smallest Euclidean norm. */
export function minNorm(Phi,y){
 const n=Phi.length,p=Phi[0].length;
 if(p<=n){
  const G=Array.from({length:p},(_,i)=>Array.from({length:p},(_,j)=>{let s=0;for(let r=0;r<n;r++)s+=Phi[r][i]*Phi[r][j];return s;}));
  const rhs=Array.from({length:p},(_,i)=>{let s=0;for(let r=0;r<n;r++)s+=Phi[r][i]*y[r];return s;});
  return solve(G,rhs);
 }
 const K=Phi.map(a=>Phi.map(b=>{let s=0;for(let j=0;j<p;j++)s+=a[j]*b[j];return s;}));
 const c=solve(K,y);
 return Array.from({length:p},(_,j)=>{let s=0;for(let r=0;r<n;r++)s+=Phi[r][j]*c[r];return s;});
}

/** The seeded data set and the pool of feature directions (the first p are used by a model with p features). */
export function draw(seed,{noise=0.5,maxFeatures=150,dim=DIM,train=TRAIN,test=TEST}={}){
 const z=normal(uniform(seed));
 const vec=()=>Array.from({length:dim},z);
 const beta=vec(),target=x=>x.reduce((s,xi,i)=>s+xi*beta[i],0)/Math.sqrt(dim);
 const xTrain=Array.from({length:train},vec),xTest=Array.from({length:test},vec);
 const yTrain=xTrain.map(x=>target(x)+noise*z()),yTest=xTest.map(target);
 const V=Array.from({length:maxFeatures},vec);
 return {dim,noise,xTrain,yTrain,xTest,yTest,V};
}

const features=(X,V,p,dim)=>X.map(x=>V.slice(0,p).map(v=>{let s=0;for(let i=0;i<dim;i++)s+=v[i]*x[i];return Math.max(0,s/Math.sqrt(dim));}));
const mse=(Phi,a,y)=>Phi.reduce((s,row,r)=>{let f=0;for(let j=0;j<a.length;j++)f+=row[j]*a[j];return s+(f-y[r])**2;},0)/y.length;

/** Train and test mean squared error, and the norm of the coefficients, for a model with p features. The test targets
 *  are noise-free, so the test error measures how far the fitted function is from the true one. */
export function fit(data,p){
 const P=features(data.xTrain,data.V,p,data.dim),a=minNorm(P,data.yTrain);
 return {p,train:mse(P,a,data.yTrain),test:mse(features(data.xTest,data.V,p,data.dim),a,data.yTest),norm:Math.hypot(...a)};
}

/** The feature counts the figure sweeps: every 5 from 5 to 150, which includes p = n = 50. */
export const FEATURE_COUNTS=Array.from({length:30},(_,i)=>5*(i+1));

/** The double-descent curve for one seed: one fit per feature count, plus the peak (largest test error). */
export function curve(seed,{noise=0.5,counts=FEATURE_COUNTS}={}){
 const data=draw(seed,{noise,maxFeatures:Math.max(...counts)});
 const fits=counts.map(p=>fit(data,p));
 const peak=fits.reduce((a,b)=>b.test>a.test?b:a),best=fits.reduce((a,b)=>b.test<a.test?b:a);
 return {n:data.xTrain.length,fits,peak,best};
}
