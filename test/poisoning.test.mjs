// Partition-and-vote certificates, checked against an exhaustive search: for small k, every vote vector within
// Hamming distance r of the original (one changed vote per poisoned sample) is enumerated, and the smallest r that can
// change the plurality prediction must be the certified count plus one.
import test from 'node:test';
import assert from 'node:assert/strict';
import {votes,counts,predict,certifiedCount,attack} from '../site/lessons/poisoning-model.mjs';

/** Plurality with ties to the smaller index, written out directly. */
const plurality=v=>{const n=[0,0,0];for(const c of v)n[c]++;const top=Math.max(...n);return n.indexOf(top);};
/** All vote vectors of length k over three classes. */
const all=k=>Array.from({length:3**k},(_,i)=>Array.from({length:k},(_,j)=>Math.floor(i/3**j)%3));
const hamming=(a,b)=>a.reduce((s,x,i)=>s+(x!==b[i]),0);

test('practice: 50 partitions voting 30 vs 15 certainly tolerate 7 poisoned samples',()=>{
 assert.equal(certifiedCount([30,15,5]),7);
 assert.equal(certifiedCount([30,15,0]),7);
});
test('exhaustive search over all vote vectors of 7 partitions: the first flip needs exactly certified + 1 changes',()=>{
 const vecs=all(7);
 for(const v of vecs){
  const p=plurality(v);let need=Infinity;
  for(const w of vecs)if(plurality(w)!==p)need=Math.min(need,hamming(v,w));
  assert.equal(predict(counts(v)),p);
  assert.equal(certifiedCount(counts(v)),need-1,v.join(''));
 }
});
test('worked example: 22, 12, 6 certify 5; the sixth poisoned sample flips A to B; swapping A and B certifies 4',()=>{
 assert.equal(certifiedCount([22,12,6]),5);
 const v=[...Array(22).fill(0),...Array(12).fill(1),...Array(6).fill(2)];
 assert.deepEqual(attack(v,5).after,[17,17,6]);assert.equal(attack(v,5).prediction,0);
 assert.deepEqual(attack(v,6).after,[16,18,6]);assert.equal(attack(v,6).prediction,1);
 assert.equal(certifiedCount([12,22,6]),4);
});
test('the figure\'s worst-case attack flips the seeded vote exactly one sample after the certified count',()=>{
 for(const seed of [1,2,3,4,5,6]){
  const v=votes(seed,50),c=certifiedCount(counts(v));
  assert.equal(v.length,50);
  for(let m=0;m<=c;m++)assert.equal(attack(v,m).flipped,false,`seed ${seed}, m ${m}`);
  assert.equal(attack(v,c+1).flipped,true,`seed ${seed}`);
  assert.equal(attack(v,c+1).poisoned.length,c+1);
 }
 assert.deepEqual(votes(9),votes(9));
});
