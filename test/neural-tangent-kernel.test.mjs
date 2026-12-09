// The two-layer network's gradient and tangent kernel, checked against finite differences and a hand-computed value,
// and the width experiment's 1/√m trend.
import test from 'node:test';
import assert from 'node:assert/strict';
import {init,output,gradient,ntk,train,sweep,DATA} from '../site/lessons/neural-tangent-kernel-model.mjs';

test('worked example: width 1, a = w = 1, b = 0 gives Θ(1, 2) = 1·2 + 1·2 + 1·1 = 5',()=>{
 const p={w:[1],b:[0],a:[1]};
 assert.equal(ntk(p,1,2),5);assert.equal(ntk(p,1,1),3);assert.equal(ntk(p,2,2),9);
});
test('the analytic gradient matches central finite differences of the output',()=>{
 const p=init(8,11),h=1e-6;
 for(const x of [-0.7,0.3,0.9]){
  const g=gradient(p,x);
  for(const k of ['w','b','a'])for(let j=0;j<8;j++){
   const up=structuredClone(p),down=structuredClone(p);up[k][j]+=h;down[k][j]-=h;
   const fd=(output(up,x)-output(down,x))/(2*h);
   assert.ok(Math.abs(fd-g[k][j])<1e-6,`${k}[${j}] at ${x}: ${fd} vs ${g[k][j]}`);
  }
 }
});
test('the kernel at initialization is nearly the same for two independent wide networks',()=>{
 const a=ntk(init(4096,1),0.5,-0.3),b=ntk(init(4096,2),0.5,-0.3);
 assert.ok(Math.abs(a-b)/Math.abs(a+b)*2<0.1,`${a} vs ${b}`);
});
test('one training step equals a gradient step built from the per-input gradient',()=>{
 const m=5,p=init(m,3),eta=0.5,n=DATA.x.length,step={w:new Array(m).fill(0),b:new Array(m).fill(0),a:new Array(m).fill(0)};
 DATA.x.forEach((x,i)=>{const r=output(p,x)-DATA.y[i],g=gradient(p,x);for(const k of ['w','b','a'])for(let j=0;j<m;j++)step[k][j]+=r*g[k][j]/n;});
 const got=train(m,{seed:3,eta,steps:1}).params;
 for(const k of ['w','b','a'])for(let j=0;j<m;j++)assert.ok(Math.abs(got[k][j]-(p[k][j]-eta*step[k][j]))<1e-12);
});
test('training lowers the loss, and the relative parameter change falls roughly like 1/√m',()=>{
 for(const seed of [1,2,3]){
  const s=sweep({seed,steps:150});
  for(const r of s.runs)assert.ok(r.lossEnd<r.lossStart,`m = ${r.m}`);
  assert.ok(s.runs.at(-1).relativeChange<s.runs[0].relativeChange/5);
  assert.ok(s.slope<-0.35&&s.slope>-0.65,`seed ${seed}: slope ${s.slope}`);
 }
});
