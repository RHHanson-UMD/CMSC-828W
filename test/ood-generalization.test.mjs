// The two summaries checked by hand and by sorting, the winners by pairwise comparison, and the designed property of
// the figure: for every seed, raising the severity makes the average and the worst domain disagree about the winner.
import test from 'node:test';
import assert from 'node:assert/strict';
import {average,worst,best,table} from '../site/lessons/ood-generalization-model.mjs';

test('practice: accuracies 80, 70, 60, 90 average 75; the worst domain is 60',()=>{
 assert.equal(average([80,70,60,90]),75);assert.equal(worst([80,70,60,90]),60);
 assert.equal((80+70+60+90)/4,75);
});
test('worked example: (92, 88, 55) against (80, 78, 74)',()=>{
 const a=[92,88,55],b=[80,78,74];
 assert.ok(Math.abs(average(a)-235/3)<1e-12);assert.ok(Math.abs(average(b)-232/3)<1e-12);
 assert.equal(best([a,b],average),0);assert.equal(best([a,b],worst),1);
 assert.equal(worst(a),55);assert.equal(worst(b),74);
});
test('summaries and winners match a recount by sorting and by pairwise comparison',()=>{
 for(const seed of [1,2,3,4,5])for(let k=0;k<=20;k++){
  const r=table(k/20,seed);
  r.acc.forEach((row,m)=>{
   assert.equal(row.length,4);
   assert.equal(r.min[m],[...row].sort((x,y)=>x-y)[0]);
   assert.ok(Math.abs(r.avg[m]*4-(row[0]+row[1]+row[2]+row[3]))<1e-9);
   for(const v of row)assert.ok(v>=0&&v<=100&&Math.abs(v*10-Math.round(v*10))<1e-9);
  });
  const wins=(vals,i)=>vals.every((x,j)=>j===i||vals[i]>x||(vals[i]===x&&i<j));
  assert.ok(wins(r.avg,r.bestAvg));assert.ok(wins(r.min,r.bestWorst));
 }
 assert.deepEqual(table(0.4,7),table(0.4,7));
});
test('at zero severity one model wins both summaries; at full severity they disagree',()=>{
 for(const seed of [1,2,3,4,5,6,7,8]){
  const a=table(0,seed),b=table(1,seed);
  assert.equal(a.bestAvg,0);assert.equal(a.bestWorst,0);
  assert.equal(b.bestAvg,0);assert.notEqual(b.bestWorst,0);
 }
});
