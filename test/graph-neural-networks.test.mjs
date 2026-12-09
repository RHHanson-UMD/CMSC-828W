// Message passing: mean aggregation over a node and its neighbours (the practice question); invariance to the order
// of neighbours and equivariance under relabelling the nodes, for a general layer with W and ReLU; a graph-level
// readout that does not depend on the labelling; and over-smoothing, with the spread shrinking every step and the
// features converging to the degree-weighted average, computed here from the stationary distribution of the walk.
import test from 'node:test';
import assert from 'node:assert/strict';
import {GRAPH,neighbours,step,layer,run,limit,spread,features,figure} from '../site/lessons/graph-neural-networks-model.mjs';
import {uniform} from '../site/lessons/rng.mjs';

const close=(a,b,tol)=>assert.ok(Math.abs(a-b)<=tol,`${a} vs ${b}`);
const path3=neighbours(3,[[0,1],[1,2]]);

test('practice: on the path 1–2–3 with features 1, 2, 3, node 1 becomes (1 + 2)/2 = 1.5',()=>{
 const h=step([1,2,3],path3);
 close(h[0],1.5,1e-12);close(h[1],2,1e-12);close(h[2],2.5,1e-12);
});

test('the aggregation does not depend on the order in which neighbours are listed',()=>{
 const n=GRAPH.names.length,nbrs=neighbours(n,GRAPH.edges),rand=uniform(8);
 const shuffled=nbrs.map(list=>[...list].sort(()=>rand()-0.5).reverse());
 const H=Array.from({length:n},()=>[rand(),rand()-0.5,rand()*2]),W=[[0.5,-1,0.2],[1,0.3,-0.7]];
 const a=layer(H,nbrs,W),b=layer(H,shuffled,W);
 a.forEach((row,v)=>row.forEach((x,d)=>close(x,b[v][d],1e-12)));
});

test('relabelling the nodes permutes the outputs the same way (equivariance), and a sum readout is unchanged',()=>{
 const n=GRAPH.names.length,rand=uniform(21);
 const H=Array.from({length:n},()=>[rand()*2-1,rand()*2-1]),W=[[0.9,-0.4],[0.3,1.1],[-0.6,0.2]];
 for(let trial=0;trial<5;trial++){
  // perm[v] is node v's new label.
  const perm=[...Array(n).keys()].sort(()=>rand()-0.5),edges=GRAPH.edges.map(([u,v])=>[perm[u],perm[v]]);
  const Hp=[];H.forEach((h,v)=>{Hp[perm[v]]=h;});
  const out=layer(H,neighbours(n,GRAPH.edges),W),outP=layer(Hp,neighbours(n,edges),W);
  out.forEach((row,v)=>row.forEach((x,d)=>close(outP[perm[v]][d],x,1e-12)));
  const readout=X=>X[0].map((_,d)=>X.reduce((t,r)=>t+r[d],0));
  readout(out).forEach((x,d)=>close(readout(outP)[d],x,1e-12));
 }
});

test('each step keeps every feature between the old minimum and maximum, so the spread never grows',()=>{
 const nbrs=neighbours(GRAPH.names.length,GRAPH.edges);
 for(const seed of [1,2,3,4]){
  const hist=run(features(seed),nbrs,40);
  for(let k=1;k<hist.length;k++){
   assert.ok(spread(hist[k])<=spread(hist[k-1])+1e-12);
   for(const x of hist[k])assert.ok(x>=Math.min(...hist[k-1])-1e-12&&x<=Math.max(...hist[k-1])+1e-12);
  }
 }
});

test('over-smoothing: features converge to the average weighted by degree + 1, the walk’s stationary distribution',()=>{
 const n=GRAPH.names.length,nbrs=neighbours(n,GRAPH.edges);
 // Independent check: the stationary distribution π of the walk "move to a uniform member of N(v) ∪ {v}" solves
 // π = πP; find it by iterating πP, then the limit of P^k h is (π · h) for every node.
 const P=Array.from({length:n},(_,v)=>{const row=Array(n).fill(0),g=[v,...nbrs[v]];for(const u of g)row[u]+=1/g.length;return row;});
 let pi=Array(n).fill(1/n);for(let i=0;i<5000;i++)pi=pi.map((_,u)=>pi.reduce((t,p,v)=>t+p*P[v][u],0));
 for(const seed of [2,5,9]){
  const h0=features(seed),target=pi.reduce((t,p,v)=>t+p*h0[v],0),hk=run(h0,nbrs,400).at(-1);
  close(limit(h0,nbrs),target,1e-9);
  for(const x of hk)close(x,target,1e-9);
  assert.ok(spread(run(h0,nbrs,60).at(-1))<1e-3*Math.max(1,spread(h0)));
 }
 const f=figure({steps:30});
 assert.equal(f.spreads.length,31);assert.ok(f.spreads[30]<f.spreads[0]/10);
 assert.deepEqual(figure({seed:4,steps:3}),figure({seed:4,steps:3}));
});

test('worked example: path a–b–c–d with features 4, 0, 2, 6',()=>{
 const nbrs=neighbours(4,[[0,1],[1,2],[2,3]]),h=step([4,0,2,6],nbrs);
 [2,2,8/3,4].forEach((x,v)=>close(h[v],x,1e-12));
 close(limit([4,0,2,6],nbrs),2.6,1e-12);
 close(run([4,0,2,6],nbrs,300).at(-1)[0],2.6,1e-9);
 close(spread(h),2,1e-12);
 // The degree-weighted sum is the same before and after the step: 2×4 + 3×0 + 3×2 + 2×6 = 26 = 2×2 + 3×2 + 3×8/3 + 2×4.
 const weighted=x=>x.reduce((t,v,i)=>t+(nbrs[i].length+1)*v,0);
 close(weighted([4,0,2,6]),26,1e-12);close(weighted(h),26,1e-12);
});
