// Iterative magnitude pruning. The fraction of weights left after k rounds that each remove a fraction p of the
// survivors, and a seeded toy weight vector pruned the same way. Pure, no DOM.
import {uniform,normal} from './rng.mjs';

/** (1 − p)^k. */
export const remaining=(p,k)=>(1-p)**k;

/** A seeded toy layer of `size` weights drawn from N(0, 1). */
export const toyWeights=(size=100,seed=1)=>{const z=normal(uniform(seed));return Array.from({length:size},z);};

/** Masks after rounds 0 … rounds. Each round removes round(p × survivors) of the surviving weights with the smallest
 *  magnitude. In a real run the survivors are retrained between rounds and their magnitudes change; in this toy they
 *  stay fixed, so the ranking does not change. */
export function prune(weights,p,rounds){
 const order=weights.map((w,i)=>i).sort((i,j)=>Math.abs(weights[i])-Math.abs(weights[j])||i-j);
 const masks=[weights.map(()=>true)];let removed=0;
 for(let r=0;r<rounds;r++){
  const alive=weights.length-removed,cut=Math.round(p*alive),mask=[...masks.at(-1)];
  for(let q=removed;q<removed+cut;q++)mask[order[q]]=false;
  removed+=cut;masks.push(mask);
 }
 return masks;
}

/** The figure: the exact curve (1 − p)^k for k = 0 … rounds, and the toy's kept fraction per round. */
export function curves(p,rounds=15,{size=100,seed=1}={}){
 const w=toyWeights(size,seed),masks=prune(w,p,rounds);
 return {weights:w,masks,exact:Array.from({length:rounds+1},(_,k)=>remaining(p,k)),toy:masks.map(m=>m.filter(Boolean).length/size)};
}
