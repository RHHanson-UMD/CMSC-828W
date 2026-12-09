// Warmup and cosine schedule, label smoothing and seed statistics, checked against hand-computed values.
import test from 'node:test';
import assert from 'node:assert/strict';
import {rate,schedule,smoothTargets,meanSpread} from '../site/lessons/efficient-training-model.mjs';

const close=(a,b,tol=1e-12)=>assert.ok(Math.abs(a-b)<=tol,`${a} vs ${b}`);

test('without warmup, the cosine schedule is halfway at t = T/2: 0.05 for η_max = 0.1, η_min = 0',()=>{
 close(rate(50,{T:100,warmup:0,etaMax:0.1,etaMin:0}),0.05);
 close(rate(0,{T:100,warmup:0,etaMax:0.1}),0.1);
 close(rate(100,{T:100,warmup:0,etaMax:0.1}),0);
 close(rate(25,{T:100,warmup:0,etaMax:0.1}),0.05*(1+Math.SQRT1_2));
});
test('worked example: T = 100, warmup 20, η_max = 0.4',()=>{
 const o={T:100,warmup:20,etaMax:0.4,etaMin:0};
 close(rate(10,o),0.2);close(rate(20,o),0.4);close(rate(60,o),0.2);close(rate(80,o),0.2*(1-Math.SQRT1_2));close(rate(100,o),0);
});
test('the mean of the plain cosine schedule over t = 0 … T is exactly half the peak, since cos(πt/T) cancels in pairs',()=>{
 close(schedule({T:100,warmup:0,etaMax:0.1}).mean,0.05);
 close(schedule({T:100,warmup:10,etaMax:0.1}).peak,0.1);
});
test('label smoothing with K = 10 and α = 0.1 gives 0.91 to the true class and 0.01 to the others',()=>{
 const q=smoothTargets(10,0.1,3);
 close(q[3],0.91);for(const [i,v] of q.entries())if(i!==3)close(v,0.01);
 close(q.reduce((a,b)=>a+b,0),1);
});
test('worked example: the two recipes differ by far less than their spread across seeds',()=>{
 const a=meanSpread([76.1,76.4,75.9]),b=meanSpread([76.3,75.8,76.2]);
 close(a.mean,228.4/3,1e-9);close(b.mean,76.1,1e-9);
 // Deviations from the mean: A (−1, 8, −7)/30, B (2, −3, 1)/10.
 close(a.sd,Math.sqrt(114/900/2),1e-9);close(b.sd,Math.sqrt(0.14/2),1e-9);
 assert.ok(Math.abs(a.mean-b.mean)<a.sd/5);
 assert.throws(()=>rate(0,{T:10,warmup:10}),RangeError);
});
