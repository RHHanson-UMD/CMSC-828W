// Random ReLU networks at initialization: the generator's direct sampling of layer factors is checked against explicit
// weight matrices, its moments against numerical integration, and its spread against the 5d/(4n) prediction.
import test from 'node:test';
import assert from 'node:assert/strict';
import {sample,summary,prediction,histogram} from '../site/lessons/infinite-depth-width-model.mjs';
import {uniform,normal} from '../site/lessons/rng.mjs';

/** Explicit networks: weight matrices with N(0, 2/n) entries, a fixed input, d ReLU layers. */
function explicit(depth,width,count,seed){
 const z=normal(uniform(seed)),out=[];
 for(let s=0;s<count;s++){
  let h=Array.from({length:width},(_,i)=>i===0?1:0);
  for(let l=0;l<depth;l++)h=Array.from({length:width},()=>{let t=0;for(let j=0;j<width;j++)t+=z()*Math.sqrt(2/width)*h[j];return Math.max(0,t);});
  out.push(Math.log(Math.hypot(...h)));
 }
 return out;
}

test('E relu(ξ)² = 1/2 and E relu(ξ)⁴ = 3/2 for a standard normal ξ (numerical integration)',()=>{
 const moment=k=>{let s=0;const N=20000,top=12,dx=top/N;for(let i=0;i<=N;i++){const x=i*dx,w=i===0||i===N?1:i%2?4:2;s+=w*x**k*Math.exp(-x*x/2)/Math.sqrt(2*Math.PI);}return s*dx/3;};
 assert.ok(Math.abs(moment(2)-0.5)<1e-9);assert.ok(Math.abs(moment(4)-1.5)<1e-9);
 // Hence each layer factor has variance (4/n)(3/2 − 1/4) = 5/n, and the prediction for d = 100, n = 200:
 assert.deepEqual(prediction(100,200),{mean:-0.625,variance:0.625});
});
test('drawing layer factors directly gives the same distribution as multiplying explicit weight matrices',()=>{
 const a=summary(explicit(6,40,600,77)),b=summary(sample({depth:6,width:40,samples:4000,seed:5}));
 assert.ok(Math.abs(a.mean-b.mean)<0.06,`means ${a.mean} vs ${b.mean}`);
 assert.ok(a.variance/b.variance>0.75&&a.variance/b.variance<1.33,`variances ${a.variance} vs ${b.variance}`);
});
test('the spread of log(‖h_d‖/‖h_0‖) matches 5d/(4n), and depends on d and n only through d/n',()=>{
 const s=summary(sample({depth:50,width:100,samples:2000,seed:9}));
 assert.ok(Math.abs(s.variance/0.625-1)<0.12,`variance ${s.variance}`);
 assert.ok(Math.abs(s.mean+0.625)<0.1,`mean ${s.mean}`);
 const t=summary(sample({depth:25,width:50,samples:2000,seed:10}));
 assert.ok(t.variance/s.variance>0.8&&t.variance/s.variance<1.25);
 const u=summary(sample({depth:100,width:100,samples:1000,seed:11}));
 assert.ok(u.variance/s.variance>1.6,'doubling the depth alone roughly doubles the variance');
});
test('histogram counts every value inside the range once',()=>{
 assert.deepEqual(histogram([0,0.1,0.5,0.99,1,2],0,1,2),[2,3]);
});
