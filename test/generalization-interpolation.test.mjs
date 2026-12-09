// Minimum-norm least squares and the double-descent peak, checked against hand solutions, gradient descent from zero
// and the defining properties of the fit.
import test from 'node:test';
import assert from 'node:assert/strict';
import {solve,minNorm,draw,fit,curve} from '../site/lessons/generalization-interpolation-model.mjs';

const close=(a,b,tol=1e-9)=>assert.ok(Math.abs(a-b)<=tol,`${a} vs ${b}`);

test('worked example: the smallest interpolant of a1 + 2a2 = 5 is (1, 2)',()=>{
 const a=minNorm([[1,2]],[5]);close(a[0],1);close(a[1],2);
});
test('worked example: a nearly singular square system amplifies label noise',()=>{
 const a=solve([[1,1],[1,1.01]],[2,2.01]),b=solve([[1,1],[1,1.01]],[2,2.02]);
 close(a[0],1,1e-9);close(a[1],1,1e-9);close(b[0],0,1e-9);close(b[1],2,1e-9);
});
test('with more features than examples the fit is the interpolant gradient descent reaches from zero',()=>{
 const Phi=[[1,0,2,1,0],[0,1,1,0,2],[1,1,0,2,1]],y=[1,-2,3];
 let a=[0,0,0,0,0];
 for(let t=0;t<20000;t++){const r=Phi.map((row,i)=>row.reduce((s,v,j)=>s+v*a[j],0)-y[i]);a=a.map((v,j)=>v-0.02*Phi.reduce((s,row,i)=>s+row[j]*r[i],0));}
 const m=minNorm(Phi,y);
 for(let j=0;j<5;j++)close(m[j],a[j],1e-6);
});
test('below p = n the fit solves the normal equations; at and above it, it interpolates the training labels',()=>{
 const data=draw(3,{noise:0.5,maxFeatures:120});
 const P=data.xTrain.map(x=>data.V.slice(0,20).map(v=>Math.max(0,v.reduce((s,vi,i)=>s+vi*x[i],0)/Math.sqrt(10))));
 const a=minNorm(P,data.yTrain),r=P.map((row,i)=>row.reduce((s,v,j)=>s+v*a[j],0)-data.yTrain[i]);
 for(let j=0;j<20;j++)close(P.reduce((s,row,i)=>s+row[j]*r[i],0),0,1e-8);
 assert.ok(fit(data,20).train>1e-3);
 for(const p of [50,80,120])assert.ok(fit(data,p).train<1e-12,`p = ${p}`);
});
test('with n = 50 training examples the test error peaks at p = 50 features',()=>{
 for(const seed of [1,2,3,4,5,6]){const c=curve(seed,{noise:0.5});assert.equal(c.n,50);assert.equal(c.peak.p,50,`seed ${seed}`);}
});
test('the same seed always draws the same data',()=>{
 assert.deepEqual(curve(2,{noise:0.3}).fits.map(f=>f.test),curve(2,{noise:0.3}).fits.map(f=>f.test));
});
