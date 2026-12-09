// Iterative magnitude pruning: the remaining fraction against repeated multiplication, and the toy pruning against
// the worked example and an independent count recursion.
import test from 'node:test';
import assert from 'node:assert/strict';
import {remaining,prune,curves,toyWeights} from '../site/lessons/lottery-tickets-model.mjs';

test('pruning 20% per round leaves 0.8·0.8·0.8·0.8·0.8 = 0.32768 after five rounds',()=>{
 assert.ok(Math.abs(remaining(0.2,5)-0.8*0.8*0.8*0.8*0.8)<1e-12);
 assert.ok(Math.abs(remaining(0.2,5)-0.328)<=0.001);
 assert.ok(Math.abs(remaining(0.3,4)-0.2401)<1e-12);
});
test('worked example: ten weights pruned by 30% per round keep 7, then 5',()=>{
 const w=[0.9,-0.1,0.4,-0.7,0.05,0.3,-0.2,0.6,0.15,-0.5],m=prune(w,0.3,2);
 const kept=r=>w.filter((_,i)=>m[r][i]);
 assert.deepEqual(kept(1),[0.9,0.4,-0.7,0.3,-0.2,0.6,-0.5]);
 assert.deepEqual(kept(2),[0.9,0.4,-0.7,0.6,-0.5]);
});
test('the toy layer keeps the largest magnitudes, never revives a weight, and follows c ← c − round(p·c)',()=>{
 for(const p of [0.05,0.2,0.35,0.5]){
  const c=curves(p,15),w=c.weights;let count=100;
  c.masks.forEach((m,r)=>{
   if(r){count-=Math.round(p*count);for(let i=0;i<100;i++)assert.ok(!m[i]||c.masks[r-1][i]);}
   assert.equal(m.filter(Boolean).length,count,`p ${p} round ${r}`);
   const keptMin=Math.min(...w.filter((_,i)=>m[i]).map(Math.abs)),prunedMax=Math.max(0,...w.filter((_,i)=>!m[i]).map(Math.abs));
   assert.ok(keptMin>=prunedMax);
  });
 }
 assert.deepEqual(toyWeights(100,1),toyWeights(100,1));
});
