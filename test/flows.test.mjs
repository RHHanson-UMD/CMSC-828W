// The coupling determinant exp(Σ s) against a finite-difference Jacobian of a six-dimensional coupling and a
// determinant by Gaussian elimination; the figure's analytic Jacobian against finite differences; the inverse; and
// the change-of-variables density checked by integrating it over the plane.
import test from 'node:test';
import assert from 'node:assert/strict';
import {forward,inverse,jacobian,logDet,logDensity,coupling,couplingInverse,detFromScales,warpedGrid} from '../site/lessons/flows-model.mjs';

const close=(a,b,tol)=>assert.ok(Math.abs(a-b)<=tol,`${a} vs ${b}`);
/** Central-difference Jacobian of F at x. */
function fdJacobian(F,x,h=1e-5){
 const n=x.length,J=Array.from({length:n},()=>Array(n).fill(0));
 for(let j=0;j<n;j++){const p=[...x],m=[...x];p[j]+=h;m[j]-=h;const fp=F(p),fm=F(m);for(let i=0;i<n;i++)J[i][j]=(fp[i]-fm[i])/(2*h);}
 return J;
}
/** Determinant by Gaussian elimination with partial pivoting. */
function det(M){
 const A=M.map(r=>[...r]),n=A.length;let d=1;
 for(let k=0;k<n;k++){
  let p=k;for(let i=k+1;i<n;i++)if(Math.abs(A[i][k])>Math.abs(A[p][k]))p=i;
  if(A[p][k]===0)return 0;if(p!==k){[A[p],A[k]]=[A[k],A[p]];d=-d;}
  d*=A[k][k];for(let i=k+1;i<n;i++){const f=A[i][k]/A[k][k];for(let j=k;j<n;j++)A[i][j]-=f*A[k][j];}
 }
 return d;
}
// Scale and shift functions of x_a = (x₁, x₂, x₃) that couple all three inputs and equal (0.5, −0.2, 0.1) at xa0.
const xa0=[0.3,-0.7,1.1];
const S=xa=>[0.5+0.2*(xa[1]+0.7)*xa[0],-0.2+0.1*Math.sin(xa[2]-1.1)+0.05*(xa[0]-0.3),0.1+0.3*(xa[0]-0.3)*(xa[1]+0.7)];
const Tf=xa=>[Math.cos(xa[0]*xa[1]),xa[2]**2-xa[0],Math.sinh(0.5*xa[1])];

test('practice: scales (0.5, −0.2, 0.1) give |det J| = e^0.4 ≈ 1.492',()=>{
 close(detFromScales([0.5,-0.2,0.1]),Math.exp(0.4),1e-15);
 close(detFromScales([0.5,-0.2,0.1]),1.492,0.001);
 const x=[...xa0,0.8,-1.2,2.5];
 assert.deepEqual(S(xa0).map(v=>+v.toFixed(12)),[0.5,-0.2,0.1]);
 const J=fdJacobian(v=>coupling(v,3,S,Tf).z,x);
 close(Math.abs(det(J)),1.4918246976412703,1e-8);
 close(coupling(x,3,S,Tf).logDet,0.4,1e-12);
});
test('the coupling Jacobian is lower triangular, with exp(s) on the diagonal',()=>{
 const x=[...xa0,0.8,-1.2,2.5],J=fdJacobian(v=>coupling(v,3,S,Tf).z,x),s=S(xa0);
 for(let i=0;i<6;i++)for(let j=i+1;j<6;j++)close(J[i][j],0,1e-9);
 for(let i=0;i<3;i++){close(J[i][i],1,1e-9);close(J[i+3][i+3],Math.exp(s[i]),1e-8);}
});
test('the inverse undoes the coupling without inverting s or t',()=>{
 for(const x of [[0.1,0.2,0.3,0.4,0.5,0.6],[-2,1,0,3,-1,0.5]]){
  const back=couplingInverse(coupling(x,3,S,Tf).z,3,S,Tf);for(let i=0;i<6;i++)close(back[i],x[i],1e-12);
 }
 for(const [a,b] of [[0.8,0.5],[-1.5,1.5],[0,0]])for(const x of [[1,0.5],[-1.7,2],[0,-1]]){
  const back=inverse(forward(x,a,b),a,b);close(back[0],x[0],1e-14);close(back[1],x[1],1e-12);
 }
});
test('the figure layer: analytic Jacobian matches finite differences and its determinant is exp(s(x₁))',()=>{
 for(const [a,b] of [[0.8,0.5],[-1.2,1.1],[1.5,-0.7]])for(const x of [[1,0.5],[-1.3,1.8],[0.2,-1]]){
  const A=jacobian(x,a,b),F=fdJacobian(v=>forward(v,a,b),x);
  for(let i=0;i<2;i++)for(let j=0;j<2;j++)close(A[i][j],F[i][j],1e-8);
  close(Math.log(Math.abs(det(F))),logDet(x,a),1e-8);
 }
});
test('the change-of-variables density integrates to 1 over the plane',()=>{
 for(const [a,b] of [[0.8,0.5],[-1.5,1.5],[1.5,-1]]){
  // Midpoint rule over x ∈ [−9, 9] × [−40, 40]; x₂ must reach far because exp(−s) stretches the latent axis back.
  const h1=0.02,h2=0.02;let s=0;
  for(let x1=-9+h1/2;x1<9;x1+=h1)for(let x2=-40+h2/2;x2<40;x2+=h2)s+=Math.exp(logDensity([x1,x2],a,b));
  close(s*h1*h2,1,1e-6);
 }
});
test('worked example: s(x₁) = 0.6x₁ and t(x₁) = x₁ − 0.8 at x = (0.5, 1)',()=>{
 const s=xa=>[0.6*xa[0]],t=xa=>[xa[0]-0.8],{z,logDet:ld}=coupling([0.5,1],1,s,t);
 close(ld,0.3,1e-15);close(Math.exp(ld),1.3499,1e-4);
 close(z[0],0.5,0);close(z[1],Math.exp(0.3)-0.3,1e-15);close(z[1],1.0499,1e-4);
 const logPz=-Math.log(2*Math.PI)-0.5*(z[0]**2+z[1]**2);
 close(logPz,-2.5140,1e-4);close(logPz+ld,-2.2140,1e-4);
 const back=couplingInverse(z,1,s,t);close(back[1],1,1e-15);
 close(Math.abs(det(fdJacobian(v=>coupling(v,1,s,t).z,[0.5,1]))),Math.exp(0.3),1e-8);
});
test('the warped grid keeps vertical lines vertical and maps each point by f',()=>{
 const g=warpedGrid(0.8,0.5,2,5,10);
 for(const line of g.vertical)for(const p of line)close(p[0],line[0][0],0);
 const p=g.horizontal[1][3],x=[-2+4*3/10,-2+4*1/4],f=forward(x,0.8,0.5);close(p[0],f[0],1e-15);close(p[1],f[1],1e-15);
});
