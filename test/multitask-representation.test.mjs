// The least-squares solver against Gaussian elimination on the normal equations and against a vanishing-ridge limit,
// the Jacobi eigensolver on a matrix with known eigenvectors, the simulated excess risk with the true representation
// and with raw inputs against the exact Gaussian-design formula σ²p/(n − p − 1), subspace recovery with enough
// diverse source tasks, the head's weight count (the practice question) and the worked example.
import test from 'node:test';
import assert from 'node:assert/strict';
import {uniform,normal} from '../site/lessons/rng.mjs';
import {parameterCounts,expectedRisk,leastSquares,eigh,orthonormal,taskData,fitError,subspaceError,simulate} from '../site/lessons/multitask-representation-model.mjs';

const close=(a,b,tol)=>assert.ok(Math.abs(a-b)<=tol,`${a} vs ${b}`);
/** Solves A x = b by Gaussian elimination with partial pivoting. */
function gauss(A,b){
 const n=A.length,M=A.map((r,i)=>[...r,b[i]]);
 for(let c=0;c<n;c++){
  let p=c;for(let r=c+1;r<n;r++)if(Math.abs(M[r][c])>Math.abs(M[p][c]))p=r;
  [M[c],M[p]]=[M[p],M[c]];
  for(let r=c+1;r<n;r++){const f=M[r][c]/M[c][c];for(let k=c;k<=n;k++)M[r][k]-=f*M[c][k];}
 }
 const x=new Array(n);for(let i=n-1;i>=0;i--){let s=M[i][n];for(let k=i+1;k<n;k++)s-=M[i][k]*x[k];x[i]=s/M[i][i];}
 return x;
}
const gram=(X,lambda=0)=>X[0].map((_,i)=>X[0].map((_,j)=>X.reduce((s,r)=>s+r[i]*r[j],0)+(i===j?lambda:0)));
const xty=(X,y)=>X[0].map((_,j)=>X.reduce((s,r,i)=>s+r[j]*y[i],0));

test('practice: a new head on a fixed 10-dimensional representation of 1000 inputs has 10 weights',()=>{
 assert.deepEqual(parameterCounts({d:1000,k:10}),{raw:1000,head:10,representation:10000});
});

test('least squares solves the normal equations when n ≥ p',()=>{
 const z=normal(uniform(11)),X=Array.from({length:25},()=>Array.from({length:6},()=>z())),y=X.map(()=>z());
 const w=leastSquares(X,y),ref=gauss(gram(X),xty(X,y));
 w.forEach((v,i)=>close(v,ref[i],1e-10));
});

test('with n < p it returns the interpolant of least norm, the limit of ridge regression as λ → 0',()=>{
 const z=normal(uniform(12)),X=Array.from({length:5},()=>Array.from({length:9},()=>z())),y=X.map(()=>z());
 const w=leastSquares(X,y);
 X.forEach((r,i)=>close(r.reduce((s,v,j)=>s+v*w[j],0),y[i],1e-10));
 const ridge=gauss(gram(X,1e-9),xty(X,y));
 w.forEach((v,i)=>close(v,ridge[i],1e-6));
});

test('the eigensolver recovers a matrix built from known eigenvectors, largest first',()=>{
 const z=normal(uniform(13)),Q=orthonormal(6,6,z),lam=[0.5,4,2,9,1,3];
 const S=Q.map((_,i)=>Q.map((_,j)=>lam.reduce((s,l,m)=>s+l*Q[i][m]*Q[j][m],0)));
 const {values,vectors}=eigh(S);
 values.forEach((v,i)=>close(v,[...lam].sort((a,b)=>b-a)[i],1e-10));
 const top=[3,1].map(m=>Q.map(r=>r[m]));
 top.forEach((q,c)=>close(Math.abs(q.reduce((s,v,i)=>s+v*vectors[i][c],0)),1,1e-10));
});

test('with the true k-dimensional representation, the excess risk averages σ²k/(n − k − 1)',()=>{
 const z=normal(uniform(14)),d=20,k=3,n=12,sigma=0.7,B=orthonormal(d,k,z),reps=4000;
 let sum=0;
 for(let r=0;r<reps;r++){const a=[z(),z(),z()],w=B.map(row=>row.reduce((s,v,j)=>s+v*a[j],0)),{X,y}=taskData(w,n,sigma,z);sum+=fitError(X,y,w,B);}
 close(sum/reps,sigma**2*k/(n-k-1),0.04*sigma**2*k/(n-k-1));
});

test('with the raw inputs, the excess risk averages σ²d/(n − d − 1) once n > d + 1',()=>{
 const z=normal(uniform(15)),d=8,n=30,sigma=0.5,reps=4000;
 let sum=0;
 for(let r=0;r<reps;r++){const w=Array.from({length:d},()=>z()),{X,y}=taskData(w,n,sigma,z);sum+=fitError(X,y,w,null);}
 close(sum/reps,sigma**2*d/(n-d-1),0.04*sigma**2*d/(n-d-1));
 close(expectedRisk(d,n,sigma**2),sigma**2*d/(n-d-1),1e-15);
});

test('enough diverse source tasks recover the subspace, and the learned head then beats raw least squares',()=>{
 const few=simulate({T:2}),many=simulate({T:30});
 assert.ok(many.subspace<0.15&&few.subspace>1,`${few.subspace} ${many.subspace}`);
 const i=many.ns.indexOf(20);
 assert.ok(many.learned[i]<many.raw[i]/5);
 assert.ok(many.oracle[i]<=many.learned[i]);
 // The true-representation curve sits near the formula at n₂ = 20, k = 4: σ²k/(n − k − 1) = 0.25 · 4/15.
 close(many.oracle[i],0.25*4/15,0.05);
 assert.deepEqual(simulate({seed:3}),simulate({seed:3}));
 const Bh=orthonormal(10,2,normal(uniform(1)));close(subspaceError(Bh,Bh),0,1e-12);
});

test('worked example: d = 50, k = 5, σ² = 1, 30 target samples',()=>{
 close(expectedRisk(5,30,1),5/24,1e-15);
 let n=52;while(expectedRisk(50,n,1)>5/24)n++;
 assert.equal(n,291);
 close(50/(291-51),5/24,1e-15);
});
