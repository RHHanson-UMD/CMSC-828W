// Gradient descent on a factorized model U Uᵀ fitting the target M = diag(3, 1), U ∈ ℝ^{2×2}, from a seeded random
// initialization of scale α. Loss L(U) = ¼‖UUᵀ − M‖²_F, gradient ∇L(U) = (UUᵀ − M)U. Pure, no DOM.
import {uniform,normal} from './rng.mjs';

export const TARGET=[[3,0],[0,1]];

const mul=(A,B)=>A.map(r=>B[0].map((_,j)=>r.reduce((s,v,k)=>s+v*B[k][j],0)));
const T=A=>A[0].map((_,j)=>A.map(r=>r[j]));
export const gram=U=>mul(U,T(U));
export const loss=(U,M=TARGET)=>{const G=gram(U);let s=0;for(let i=0;i<2;i++)for(let j=0;j<2;j++)s+=(G[i][j]-M[i][j])**2;return s/4;};
export const gradient=(U,M=TARGET)=>{const G=gram(U),R=G.map((r,i)=>r.map((v,j)=>v-M[i][j]));return mul(R,U);};

/** Eigenvalues (largest first) of a symmetric 2 × 2 matrix; for UUᵀ they are its singular values. */
export function eig2([[a,b],[,d]]){const m=(a+d)/2,r=Math.hypot((a-d)/2,b);return [m+r,m-r];}

/** U₀ = α G with G a seeded 2 × 2 matrix of standard normals. */
export function initial(alpha,seed){const z=normal(uniform(seed));return [[alpha*z(),alpha*z()],[alpha*z(),alpha*z()]];}

/** Runs gradient descent towards `target` (default diag(3, 1)) and records the singular values of UUᵀ at every step. */
export function run({alpha=1e-3,eta=0.05,steps=400,seed=1,start,target=TARGET}={}){
 let U=start?start.map(r=>[...r]):initial(alpha,seed);const values=[eig2(gram(U))];
 for(let t=0;t<steps;t++){const g=gradient(U,target);U=U.map((r,i)=>r.map((v,j)=>v-eta*g[i][j]));values.push(eig2(gram(U)));}
 return {values,final:U};
}

/** The first step at which singular value k (0 = largest) reaches the given level, or null. */
export const reach=(values,k,level)=>{const i=values.findIndex(v=>v[k]>=level);return i<0?null:i;};
