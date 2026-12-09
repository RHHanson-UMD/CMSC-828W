// Multi-task linear representation learning. Every task's regression vector lies in one unknown k-dimensional subspace
// of ℝ^d: w_t = B a_t with B a d × k matrix with orthonormal columns. T source tasks, n₁ samples each, estimate the
// subspace (least squares per task, then the top-k eigenvectors of Σ_t ŵ_t ŵ_tᵀ). A new target task with n₂ samples
// is then fitted three ways: by least squares on the raw d inputs (d weights), on the learned k features B̂ᵀx (k
// weights), and on the true features Bᵀx (k weights). Inputs are standard normal, so a fitted vector ŵ has excess
// risk 𝔼[(ŵᵀx − wᵀx)²] = ‖ŵ − w‖² exactly. Seeded, pure, no DOM.
import {uniform,normal} from './rng.mjs';

/** Weights fitted for a new task: d with raw inputs, k with a fixed k-dimensional representation (no bias). */
export const parameterCounts=({d,k})=>({raw:d,head:k,representation:d*k});
/** 𝔼‖ŵ − w‖² of least squares with p standard normal inputs, n > p + 1 samples and noise variance σ²: σ²p/(n − p − 1). */
export const expectedRisk=(p,n,sigma2)=>n>p+1?sigma2*p/(n-p-1):Infinity;

const dot=(a,b)=>a.reduce((s,v,i)=>s+v*b[i],0);
const T_=A=>A[0].map((_,j)=>A.map(r=>r[j]));
const mul=(A,B)=>{const Bt=T_(B);return A.map(r=>Bt.map(c=>dot(r,c)));};
const matVec=(A,v)=>A.map(r=>dot(r,v));

/** Solves S x = b for a symmetric positive definite S by Cholesky factorization. */
export function solveSPD(S,b){
 const n=S.length,L=S.map(()=>new Array(n).fill(0));
 for(let i=0;i<n;i++)for(let j=0;j<=i;j++){
  let s=S[i][j];for(let m=0;m<j;m++)s-=L[i][m]*L[j][m];
  L[i][j]=i===j?Math.sqrt(Math.max(s,1e-300)):s/L[j][j];
 }
 const y=new Array(n);for(let i=0;i<n;i++){let s=b[i];for(let m=0;m<i;m++)s-=L[i][m]*y[m];y[i]=s/L[i][i];}
 const x=new Array(n);for(let i=n-1;i>=0;i--){let s=y[i];for(let m=i+1;m<n;m++)s-=L[m][i]*x[m];x[i]=s/L[i][i];}
 return x;
}
/** Least squares for X (n × p) and y: (XᵀX)⁻¹Xᵀy when n ≥ p, and the minimum-norm interpolant Xᵀ(XXᵀ)⁻¹y when n < p. */
export function leastSquares(X,y){
 const n=X.length,p=X[0].length;
 if(n>=p){const Xt=T_(X);return solveSPD(mul(Xt,X),matVec(Xt,y));}
 const c=solveSPD(mul(X,T_(X)),y);
 return X[0].map((_,j)=>X.reduce((s,r,i)=>s+r[j]*c[i],0));
}

/** Eigenvalues and eigenvectors (columns of V) of a symmetric matrix by cyclic Jacobi rotations, largest first. */
export function eigh(S){
 const n=S.length,A=S.map(r=>[...r]),V=S.map((_,i)=>S.map((_,j)=>i===j?1:0));
 for(let sweep=0;sweep<60;sweep++){
  let off=0;for(let i=0;i<n;i++)for(let j=i+1;j<n;j++)off+=A[i][j]**2;
  if(off<1e-22*Math.max(1,A.reduce((s,r,i)=>s+r[i]**2,0)))break;
  for(let p=0;p<n;p++)for(let q=p+1;q<n;q++){
   if(Math.abs(A[p][q])<1e-300)continue;
   const th=(A[q][q]-A[p][p])/(2*A[p][q]),t=Math.sign(th||1)/(Math.abs(th)+Math.sqrt(th*th+1)),c=1/Math.sqrt(t*t+1),s=t*c;
   for(let k=0;k<n;k++){const a=A[k][p],b=A[k][q];A[k][p]=c*a-s*b;A[k][q]=s*a+c*b;}
   for(let k=0;k<n;k++){const a=A[p][k],b=A[q][k];A[p][k]=c*a-s*b;A[q][k]=s*a+c*b;}
   for(let k=0;k<n;k++){const a=V[k][p],b=V[k][q];V[k][p]=c*a-s*b;V[k][q]=s*a+c*b;}
  }
 }
 const order=A.map((r,i)=>[r[i],i]).sort((a,b)=>b[0]-a[0]);
 return {values:order.map(o=>o[0]),vectors:V.map(r=>order.map(o=>r[o[1]]))};
}

/** A d × k matrix with orthonormal columns (Gram–Schmidt on standard normal columns). */
export function orthonormal(d,k,z){
 const cols=[];
 for(let j=0;j<k;j++){
  let v=Array.from({length:d},()=>z());
  for(const c of cols){const a=dot(v,c);v=v.map((x,i)=>x-a*c[i]);}
  const s=Math.sqrt(dot(v,v));cols.push(v.map(x=>x/s));
 }
 return T_(cols);
}
const gaussMatrix=(n,p,z)=>Array.from({length:n},()=>Array.from({length:p},()=>z()));
/** n samples of a task with regression vector w: standard normal inputs and noise of standard deviation σ. */
export function taskData(w,n,sigma,z){const X=gaussMatrix(n,w.length,z);return {X,y:X.map(r=>dot(r,w)+sigma*z())};}

/** The learned representation: least squares on each source task, then the top-k eigenvectors of Σ_t ŵ_t ŵ_tᵀ. */
export function learnRepresentation({B,k,T,n1,sigma,z}){
 const d=B.length,M=B.map(()=>new Array(d).fill(0));
 for(let t=0;t<T;t++){
  const a=Array.from({length:k},()=>z()),w=matVec(B,a),{X,y}=taskData(w,n1,sigma,z),wh=leastSquares(X,y);
  for(let i=0;i<d;i++)for(let j=0;j<d;j++)M[i][j]+=wh[i]*wh[j];
 }
 return eigh(M).vectors.map(r=>r.slice(0,k));
}
/** ‖sin Θ‖_F² = k − ‖B̂ᵀB‖_F² between the column spans of two d × k orthonormal matrices: 0 when they agree. */
export const subspaceError=(Bh,B)=>B[0].length-mul(T_(Bh),B).flat().reduce((s,v)=>s+v*v,0);

/** Excess risk ‖ŵ − w‖² of least squares on the features xᵀR (R = null for the raw inputs). */
export function fitError(X,y,w,R){
 const wh=R?matVec(R,leastSquares(mul(X,R),y)):leastSquares(X,y);
 return wh.reduce((s,v,i)=>s+(v-w[i])**2,0);
}

export const DEFAULTS={d:40,k:4,T:15,n1:60,sigma:0.5,reps:20,ns:Array.from({length:40},(_,i)=>2*i+2)};

/** The figure's curves: mean target excess risk over `reps` target tasks at each n₂ in ns, for raw inputs, the
 *  learned representation and the true one. The three fits share each target task's data. */
export function simulate(opts={}){
 const {d,k,T,n1,sigma,reps,ns,seed=1}={...DEFAULTS,...opts};
 const zs=normal(uniform(seed)),B=orthonormal(d,k,zs),Bh=learnRepresentation({B,k,T,n1,sigma,z:zs});
 const zt=normal(uniform(seed+7919)),sum={raw:ns.map(()=>0),learned:ns.map(()=>0),oracle:ns.map(()=>0)};
 for(let r=0;r<reps;r++){
  const w=matVec(B,Array.from({length:k},()=>zt())),{X,y}=taskData(w,Math.max(...ns),sigma,zt);
  ns.forEach((n,i)=>{
   const Xn=X.slice(0,n),yn=y.slice(0,n);
   sum.raw[i]+=fitError(Xn,yn,w,null);sum.learned[i]+=fitError(Xn,yn,w,Bh);sum.oracle[i]+=fitError(Xn,yn,w,B);
  });
 }
 const mean=a=>a.map(v=>v/reps);
 return {ns,raw:mean(sum.raw),learned:mean(sum.learned),oracle:mean(sum.oracle),subspace:subspaceError(Bh,B),d,k,T,sigma};
}
