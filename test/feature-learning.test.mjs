// The factorized model U Uᵀ: gradient against finite differences, a diagonal start against independent scalar
// recursions, and the order in which the singular values are learned.
import test from 'node:test';
import assert from 'node:assert/strict';
import {loss,gradient,eig2,run,reach} from '../site/lessons/feature-learning-model.mjs';

test('the gradient (UUᵀ − M)U matches central finite differences of ¼‖UUᵀ − M‖²',()=>{
 const U=[[0.3,-1.2],[0.8,0.5]],g=gradient(U),h=1e-6;
 for(let i=0;i<2;i++)for(let j=0;j<2;j++){
  const up=U.map(r=>[...r]),down=U.map(r=>[...r]);up[i][j]+=h;down[i][j]-=h;
  assert.ok(Math.abs((loss(up)-loss(down))/(2*h)-g[i][j])<1e-7);
 }
});
test('eigenvalues of symmetric 2 × 2 matrices',()=>{
 assert.deepEqual(eig2([[2,1],[1,2]]),[3,1]);assert.deepEqual(eig2([[0.5,0],[0,4]]),[4,0.5]);
});
test('worked example: from diag(0.01, 0.01) towards diag(2, 0.5) with η = 0.05, steps 52 and 172',()=>{
 const scalar=(lambda,level)=>{let u=0.01,t=0;while(u*u<level){u*=1-0.05*(u*u-lambda);t++;}return t;};
 const {values}=run({start:[[0.01,0],[0,0.01]],eta:0.05,steps:400,target:[[2,0],[0,0.5]]});
 assert.equal(reach(values,0,1),scalar(2,1));assert.equal(reach(values,1,0.25),scalar(0.5,0.25));
 assert.equal(scalar(2,1),52);assert.equal(scalar(0.5,0.25),172);
 assert.ok(Math.abs(Math.sqrt(values[1][0])-0.01*(1+0.05*(2-1e-4)))<1e-15);
});
test('from a small random initialization the singular value 3 is learned before 1, and both are reached',()=>{
 for(const seed of [1,2,3,4,5]){
  const {values}=run({alpha:1e-3,eta:0.05,steps:400,seed});
  assert.ok(reach(values,0,1.5)<reach(values,1,0.5),`seed ${seed}`);
  assert.ok(Math.abs(values.at(-1)[0]-3)<1e-3&&Math.abs(values.at(-1)[1]-1)<1e-3,`seed ${seed}`);
 }
});
