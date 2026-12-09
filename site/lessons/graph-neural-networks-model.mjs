// Message passing on a small graph. Each step replaces every node's feature by the mean over the node and its
// neighbours, h_v ← mean{h_u : u ∈ N(v) ∪ {v}}, which is a graph-network layer with W = I and no nonlinearity. A general
// layer h_v ← σ(W · mean{h_u}) for vector features is included for the symmetry tests. Repeated steps make the features
// converge to one value, the average of the starting features weighted by d_v + 1 (degree plus the self-loop):
// over-smoothing. Seeded, pure, no DOM.
import {uniform} from './rng.mjs';

/** The figure's graph: a triangle a–b–c joined through c–d to a four-cycle d–e–g–f. Positions are in [0, 1]². */
export const GRAPH={
 names:['a','b','c','d','e','f','g'],
 pos:[[0.06,0.2],[0.06,0.8],[0.32,0.5],[0.56,0.5],[0.76,0.15],[0.76,0.85],[0.96,0.5]],
 edges:[[0,1],[0,2],[1,2],[2,3],[3,4],[3,5],[4,6],[5,6]],
};
export const DEFAULTS={seed:2,steps:0};
export const MAX_STEPS=30;

/** Neighbour lists from an edge list on n nodes. */
export function neighbours(n,edges){
 const out=Array.from({length:n},()=>[]);
 for(const [u,v] of edges){out[u].push(v);out[v].push(u);}
 return out;
}

/** One mean-aggregation step for scalar features. */
export function step(h,nbrs){
 return h.map((hv,v)=>(hv+nbrs[v].reduce((t,u)=>t+h[u],0))/(nbrs[v].length+1));
}

/** One layer for vector features: h_v ← σ(W · mean{h_u : u ∈ N(v) ∪ {v}}), W a matrix (rows of numbers). */
export function layer(H,nbrs,W,act=x=>Math.max(0,x)){
 return H.map((hv,v)=>{
  const group=[hv,...nbrs[v].map(u=>H[u])],m=hv.map((_,d)=>group.reduce((t,g)=>t+g[d],0)/group.length);
  return W.map(row=>act(row.reduce((t,w,d)=>t+w*m[d],0)));
 });
}

/** Features after 0, 1, …, k steps. */
export function run(h0,nbrs,k){const out=[h0];for(let i=0;i<k;i++)out.push(step(out.at(-1),nbrs));return out;}

/** The value repeated steps converge to on a connected graph: Σ (d_v + 1) h_v / Σ (d_v + 1). */
export function limit(h0,nbrs){
 let num=0,den=0;h0.forEach((h,v)=>{num+=(nbrs[v].length+1)*h;den+=nbrs[v].length+1;});return num/den;
}

export const spread=h=>Math.max(...h)-Math.min(...h);

/** Seeded starting features: whole numbers from 0 to 9. */
export function features(seed,n=GRAPH.names.length){const u=uniform(seed);return Array.from({length:n},()=>Math.floor(10*u()));}

/** Everything the figure shows after `steps` steps. */
export function figure({seed=DEFAULTS.seed,steps=DEFAULTS.steps}={}){
 const nbrs=neighbours(GRAPH.names.length,GRAPH.edges),h0=features(seed),hist=run(h0,nbrs,steps),h=hist.at(-1);
 return {h0,h,nbrs,steps,spread:spread(h),spreads:hist.map(spread),limit:limit(h0,nbrs),mean:h0.reduce((a,b)=>a+b,0)/h0.length};
}
