// Scaled dot-product attention: the scale factor (the practice question), softmax against its definition, outputs as
// convex combinations of the values, equivariance under permuting the sequence, the variance of a dot product of
// d_k unit-variance components (Monte Carlo against d_k, and about 1 after scaling), saturation without the scaling,
// and the worked example.
import test from 'node:test';
import assert from 'node:assert/strict';
import {uniform,normal} from '../site/lessons/rng.mjs';
import {scaleFactor,softmax,attention,entropy,model,sequence} from '../site/lessons/sequence-models-model.mjs';

const close=(a,b,tol)=>assert.ok(Math.abs(a-b)<=tol,`${a} vs ${b}`);

test('practice: with d_k = 64 the factor applied to QKᵀ is 1/8 = 0.125',()=>{
 close(scaleFactor(64),0.125,1e-15);close(scaleFactor(4),0.5,1e-15);
});

test('softmax matches exp(s_i)/Σ exp(s_j), even for large scores',()=>{
 const s=[1,-2,0.5,3];
 const direct=s.map(v=>Math.exp(v)/s.reduce((t,u)=>t+Math.exp(u),0));
 softmax(s).forEach((v,i)=>close(v,direct[i],1e-15));
 const big=softmax([1000,999]);close(big[0],1/(1+Math.exp(-1)),1e-12);
});

test('each output is a convex combination of the values, and permuting keys with values changes nothing',()=>{
 const {Q,K,V}=sequence({seed:3,dk:8}),r=attention(Q,K,V,scaleFactor(8));
 for(const w of r.weights){close(w.reduce((a,b)=>a+b,0),1,1e-12);assert.ok(w.every(v=>v>0));}
 for(let j=0;j<V[0].length;j++){
  const col=V.map(v=>v[j]),lo=Math.min(...col),hi=Math.max(...col);
  for(const o of r.out)assert.ok(o[j]>=lo-1e-12&&o[j]<=hi+1e-12);
 }
 const perm=[3,0,5,1,4,2],p=attention(Q,perm.map(i=>K[i]),perm.map(i=>V[i]),scaleFactor(8));
 p.out.forEach((o,i)=>o.forEach((v,j)=>close(v,r.out[i][j],1e-12)));
});

test('a dot product of d_k independent unit-variance components has variance d_k; scaled by 1/√d_k it has variance 1',()=>{
 const z=normal(uniform(17)),N=20000;
 for(const dk of [4,64]){
  let s=0,s2=0;
  for(let t=0;t<N;t++){let d=0;for(let i=0;i<dk;i++)d+=z()*z();s+=d;s2+=d*d;}
  const varRaw=s2/N-(s/N)**2;
  close(varRaw/dk,1,0.05);
  close(varRaw*scaleFactor(dk)**2,1,0.05);
 }
});

test('with the 1/√d_k scaling the toy scores keep a similar spread at every d_k; without it they grow like √d_k and saturate',()=>{
 const scaled=[4,16,64,256].map(dk=>model({dk,a:0.5}).scoreSd);
 assert.ok(Math.max(...scaled)/Math.min(...scaled)<2,String(scaled));
 const raw16=model({dk:16,a:0}).scoreSd,raw256=model({dk:256,a:0}).scoreSd;
 close(raw256/raw16,4,1.2);
 const sat=model({dk:256,a:0}),soft=model({dk:256,a:0.5});
 assert.ok(sat.maxWeight>0.95&&soft.maxWeight<0.9,`${sat.maxWeight} ${soft.maxWeight}`);
 assert.ok(sat.meanEntropy<soft.meanEntropy);
 close(entropy([0.25,0.25,0.25,0.25]),Math.log(4),1e-15);
 assert.deepEqual(model({seed:2}),model({seed:2}));
});

test('worked example: d_k = 4, scores 2, 1, 0 scaled by ½, values 1, 2, 3',()=>{
 const q=[[1,1,0,0]],K=[[1,1,0,0],[1,0,1,0],[0,0,1,1]],V=[[1],[2],[3]];
 const r=attention(q,K,V,scaleFactor(4));
 assert.deepEqual(r.scores[0],[1,0.5,0]);
 const w=r.weights[0];
 close(w[0],0.5065,1e-4);close(w[1],0.3072,1e-4);close(w[2],0.1863,1e-4);
 close(r.out[0][0],1.680,1e-3);
 const raw=attention(q,K,V,1).weights[0];
 close(raw[0],0.665,1e-3);close(raw[1],0.245,1e-3);close(raw[2],0.090,1e-3);
});
