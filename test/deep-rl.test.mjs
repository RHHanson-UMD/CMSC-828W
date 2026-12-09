// Value iteration against the Bellman linear system: after convergence, the greedy policy's value, found by solving
// (I − γP_π)v = r_π with Gaussian elimination, equals the iterated values. Also the transition probabilities, the
// γ-contraction of each sweep, the stopping bound, the discounted return (the practice question), the Q-learning
// target and update, and the worked example.
import test from 'node:test';
import assert from 'node:assert/strict';
import {discountedReturn,qTarget,qUpdate,grid,transitions,backup,greedy,iterate,converge,sweepsUntil,model,DEFAULTS} from '../site/lessons/deep-rl-model.mjs';

const close=(a,b,tol)=>assert.ok(Math.abs(a-b)<=tol,`${a} vs ${b}`);
function solve(A,b){
 const n=A.length,M=A.map((r,i)=>[...r,b[i]]);
 for(let c=0;c<n;c++){
  let p=c;for(let r=c+1;r<n;r++)if(Math.abs(M[r][c])>Math.abs(M[p][c]))p=r;
  [M[c],M[p]]=[M[p],M[c]];
  for(let r=c+1;r<n;r++){const f=M[r][c]/M[c][c];for(let k=c;k<=n;k++)M[r][k]-=f*M[c][k];}
 }
 const x=new Array(n);for(let i=n-1;i>=0;i--){let s=M[i][n];for(let k=i+1;k<n;k++)s-=M[i][k]*x[k];x[i]=s/M[i][i];}
 return x;
}
/** The value of a fixed policy: v = r_π + γP_π v, with v = 0 at the end states. Built from the layout here. */
function policyValue(g,policy,gamma,slip){
 const n=g.cells.length,A=g.cells.map((_,i)=>g.cells.map((_,j)=>i===j?1:0)),b=new Array(n).fill(0);
 const moves=[[-1,0],[0,1],[1,0],[0,-1]];
 g.cells.forEach((cell,s)=>{
  if(cell.terminal)return;
  const a=policy[s];
  for(const [d,p] of [[a,1-slip],[(a+1)%4,slip/2],[(a+3)%4,slip/2]]){
   const key=`${cell.r+moves[d][0]},${cell.c+moves[d][1]}`,next=g.index.has(key)?g.index.get(key):s;
   b[s]+=p*g.cells[next].reward;A[s][next]-=gamma*p;
  }
 });
 return solve(A,b);
}

test('practice: rewards 1, 1, 1 with γ = 0.9 give 1 + 0.9 + 0.81 = 2.71',()=>{
 close(discountedReturn([1,1,1],0.9),2.71,1e-12);
 close(discountedReturn([1,1,1],0.9),[1,1,1].reduce((s,r,t)=>s+0.9**t*r,0),1e-15);
});

test('transition probabilities sum to 1, and walls and edges keep the agent in place',()=>{
 const g=grid();
 g.cells.forEach((_,s)=>{for(let a=0;a<4;a++)close(transitions(g,s,a).reduce((t,[,p])=>t+p,0),1,1e-15);});
 // The start is the bottom-left corner: moving left keeps it there with 0.8 + 0.1 (the slip down hits the edge).
 const left=new Map(transitions(g,g.start,3));
 close(left.get(g.start),0.9,1e-15);
});

test('after convergence, value iteration matches the greedy policy’s value from the Bellman linear system',()=>{
 const g=grid();
 for(const [gamma,slip] of [[0.9,0.2],[0.6,0.2],[0.99,0.1],[0.9,0]]){
  const {V}=converge(g,gamma,slip),pi=greedy(g,V,gamma,slip),v=policyValue(g,pi,gamma,slip);
  v.forEach((x,i)=>close(V[i],x,1e-9));
  // No single-state change of action improves on the greedy policy's value (it satisfies the optimality equation).
  g.cells.forEach((cell,s)=>{if(cell.terminal)return;for(let a=0;a<4;a++){const alt=[...pi];alt[s]=a;assert.ok(policyValue(g,alt,gamma,slip)[s]<=v[s]+1e-9);}});
 }
});

test('each sweep is a γ-contraction toward V*, and the stopping bound holds',()=>{
 const g=grid(),gamma=0.8,{V:star}=converge(g,gamma),seq=iterate(g,gamma,25);
 const sup=(a,b)=>Math.max(...a.map((v,i)=>Math.abs(v-b[i])));
 for(let k=1;k<seq.length;k++){
  assert.ok(sup(seq[k],star)<=gamma*sup(seq[k-1],star)+1e-12);
  assert.ok(sup(seq[k],star)<=gamma/(1-gamma)*sup(seq[k],seq[k-1])+1e-12);
 }
 const k=sweepsUntil(gamma,1e-6),near=model({gamma,k});
 assert.ok(near.change<1e-6&&model({gamma,k:k-1}).change>=1e-6);
 const m=model({gamma:0.9,k:200});
 assert.ok(m.error<1e-8&&m.change<1e-8);
 assert.equal(model({k:0}).policy,null);
 assert.deepEqual(backup(g,star,gamma).map(v=>+v.toFixed(9)),star.map(v=>+v.toFixed(9)));
});

test('the optimal values are sensible: the cell beside the goal is worth more than the start',()=>{
 const g=grid(),{V}=converge(g,DEFAULTS.gamma),beside=g.index.get('0,3');
 assert.ok(V[beside]>V[g.start]&&V[beside]<1);
});

test('worked example: rewards 0, 0, 5 with γ = 0.8; a Q-learning target and update',()=>{
 close(discountedReturn([0,0,5],0.8),3.2,1e-12);
 const y=qTarget(1,0.9,[2,5,3]);close(y,5.5,1e-12);
 close(qUpdate(4,y,0.1),4.15,1e-12);
 assert.equal(qTarget(1,0.9,[2,5,3],true),1);
 close(qUpdate(4,qTarget(1,0.9,[2,5,3],true),0.1),3.7,1e-12);
});
