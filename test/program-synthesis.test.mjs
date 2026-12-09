// Program synthesis: pass@k with independent samples (the practice question) against a direct simulation and the
// unbiased estimator against an exact count over subsets; the program counts against a brute-force enumeration; and
// the pruned search against a brute-force search over every program, for the presets and for random example sets.
import test from 'node:test';
import assert from 'node:assert/strict';
import {passAtK,passAtKEstimate,countAll,search,evaluate,size,pretty,parseExamples,figure,PRESETS} from '../site/lessons/program-synthesis-model.mjs';
import {uniform} from '../site/lessons/rng.mjs';

const close=(a,b,tol)=>assert.ok(Math.abs(a-b)<=tol,`${a} vs ${b}`);

/** Every program of size s, built independently of the model as nested arrays [op, left, right] or a leaf string. */
const memo=new Map();
function all(s){
 if(memo.has(s))return memo.get(s);
 let out=[];
 if(s===1)out=['x','1','2','3'];
 else for(let a=1;a<s-1;a+=2)for(const op of ['+','−','×'])for(const l of all(a))for(const r of all(s-1-a))out.push([op,l,r]);
 memo.set(s,out);return out;
}
const run=(p,x)=>typeof p==='string'?(p==='x'?x:+p):p[0]==='+'?run(p[1],x)+run(p[2],x):p[0]==='−'?run(p[1],x)-run(p[2],x):run(p[1],x)*run(p[2],x);
/** The smallest size (≤ maxSize) at which some program matches every example, by trying every program. */
function bruteMinimal(pairs,maxSize){
 for(let s=1;s<=maxSize;s+=2)if(all(s).some(p=>pairs.every(([x,y])=>run(p,x)===y)))return s;
 return null;
}

test('practice: ten independent samples, each correct with probability 0.1, give pass@10 = 1 − 0.9¹⁰ ≈ 0.6513',()=>{
 close(passAtK(0.1,10),0.6513215599,1e-9);
 close(passAtK(0.1,10),0.651,0.001);
});

test('pass@k matches a direct simulation of k independent samples',()=>{
 const rand=uniform(5);
 for(const [p,k] of [[0.1,10],[0.05,20],[0.3,3]]){
  let hits=0;const trials=40000;
  for(let t=0;t<trials;t++){let any=false;for(let j=0;j<k;j++)if(rand()<p)any=true;if(any)hits++;}
  close(hits/trials,passAtK(p,k),0.01);
 }
});

test('the unbiased estimator 1 − C(n−c, k)/C(n, k) equals the share of k-subsets of the n samples with a correct one',()=>{
 const subsets=(n,k)=>{const out=[];const rec=(start,acc)=>{if(acc.length===k){out.push(acc);return;}for(let i=start;i<n;i++)rec(i+1,[...acc,i]);};rec(0,[]);return out;};
 for(const [n,c,k] of [[10,2,3],[8,1,1],[9,4,5],[6,0,2],[7,6,3]]){
  const S=subsets(n,k),good=S.filter(s=>s.some(i=>i<c)).length;
  close(passAtKEstimate(n,c,k),good/S.length,1e-12);
 }
 close(passAtKEstimate(10,2,3),1-56/120,1e-12);
 // Averaged over the number of correct samples, the estimator is unbiased for 1 − (1 − p)^k.
 const p=0.2,n=10,k=3,binom=(a,b)=>{let r=1;for(let i=0;i<b;i++)r=r*(a-i)/(i+1);return r;};
 let mean=0;for(let c=0;c<=n;c++)mean+=binom(n,c)*p**c*(1-p)**(n-c)*passAtKEstimate(n,c,k);
 close(mean,passAtK(p,k),1e-12);
});

test('countAll agrees with a brute-force enumeration of every program',()=>{
 for(const s of [1,3,5,7])assert.equal(countAll(s),all(s).length,`size ${s}`);
 assert.deepEqual([1,3,5,7,9].map(countAll),[4,48,1152,34560,1161216]);
 assert.equal(countAll(4),0);
});

test('the pruned search finds a program of the same minimal size as a brute-force search, and it fits the examples',()=>{
 const cases=PRESETS.map(p=>parseExamples(p.examples).pairs);
 const rand=uniform(17);
 for(let t=0;t<25;t++){
  // Random targets: the outputs of a random program of size up to 7 on three or four random inputs, or random outputs.
  const xs=[...new Set(Array.from({length:3+(t%2)},()=>Math.floor(rand()*9)-3))];
  if(t%5===4){cases.push(xs.map(x=>[x,Math.floor(rand()*60)-20]));continue;}
  const s=1+2*Math.floor(rand()*4),pool=all(s),p=pool[Math.floor(rand()*pool.length)];
  cases.push(xs.map(x=>[x,run(p,x)]));
 }
 for(const pairs of cases){
  const r=search(pairs,7),brute=bruteMinimal(pairs,7);
  assert.equal(r.size,brute,JSON.stringify(pairs));
  if(r.program){
   assert.equal(size(r.program),r.size);
   for(const [x,y] of pairs)assert.equal(evaluate(r.program,x),y,`${pretty(r.program)} at ${x}`);
  }
 }
});

test('pruning keeps far fewer programs than exist, and the presets find their expected programs',()=>{
 const r=search(parseExamples('1→7, 2→100, 3→−5').pairs,7);
 assert.equal(r.program,null);
 for(const row of r.stats)assert.ok(row.kept<=row.built&&row.built<=row.all,JSON.stringify(row));
 assert.ok(r.stats.at(-1).built<r.stats.at(-1).all/5);
 const sq=figure({examples:'1→1, 2→4, 3→9'});assert.equal(pretty(sq.program),'x × x');
 const lin=figure({examples:'1→3, 2→5, 4→9'});assert.equal(lin.size,5);
});

test('example parsing accepts several arrows and minus signs and rejects contradictions',()=>{
 assert.deepEqual(parseExamples('0→−2; 1 -> 1, 4:10, 5=13').pairs,[[0,-2],[1,1],[4,10],[5,13]]);
 assert.ok(parseExamples('1→2, 1→3').error);
 assert.ok(parseExamples('a→b').error);
 assert.ok(parseExamples('').error);
});

test('worked example: p = 0.05 and k = 20; samples needed for 0.9; the estimator with n = 10, c = 2, k = 3',()=>{
 close(passAtK(0.05,20),0.6415,0.0001);
 const need=Math.ceil(Math.log(0.1)/Math.log(0.95));
 assert.equal(need,45);assert.ok(passAtK(0.05,44)<0.9&&passAtK(0.05,45)>=0.9);
 close(passAtKEstimate(10,2,3),0.5333,0.0001);
 close(passAtK(0.2,3),0.488,1e-12);
 assert.equal(pretty(figure({examples:'1→3'}).program),'3');
});
