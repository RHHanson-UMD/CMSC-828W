// Few-shot classification with prototypes, and the MAML inner step. A task has three classes in the plane (the
// embedding is the identity, so a point is its own feature vector). The support set holds a few labelled points per
// class; each class's prototype is the mean of its support points, and a point gets the class of the nearest
// prototype in squared Euclidean distance. A seeded query set measures accuracy. Pure, no DOM.
import {uniform,normal} from './rng.mjs';

export const CLASSES=3,LIM=4;
export const CENTRES=[[-1.6,-1],[1.6,-1],[0,1.7]];
export const SPREAD=0.9;

/** Squared Euclidean distance. */
export const sqdist=(a,b)=>(a[0]-b[0])**2+(a[1]-b[1])**2;
const clampPoint=([x,y])=>[Math.max(-LIM,Math.min(LIM,x)),Math.max(-LIM,Math.min(LIM,y))];

/** `shots` support points and `query` query points per class, around the class centres. */
export function sample(seed,{shots=2,query=30}={}){
 const z=normal(uniform(seed)),draw=c=>clampPoint([CENTRES[c][0]+SPREAD*z(),CENTRES[c][1]+SPREAD*z()]);
 const support=[],q=[];
 for(let c=0;c<CLASSES;c++)for(let i=0;i<5;i++){const x=draw(c);if(i<shots)support.push({x,y:c});}
 for(let c=0;c<CLASSES;c++)for(let i=0;i<query;i++)q.push({x:draw(c),y:c});
 return {support,query:q};
}

/** c_n = the mean of class n's support points (null for a class with none). */
export function prototypes(support,classes=CLASSES){
 return Array.from({length:classes},(_,c)=>{
  const pts=support.filter(p=>p.y===c);if(!pts.length)return null;
  return [0,1].map(i=>pts.reduce((s,p)=>s+p.x[i],0)/pts.length);
 });
}
/** The class of the nearest prototype in squared Euclidean distance (ties go to the lower class); −1 if none. */
export function classify(x,protos){
 let best=-1,bd=Infinity;
 protos.forEach((c,i)=>{if(c){const d=sqdist(x,c);if(d<bd){bd=d;best=i;}}});
 return best;
}
/** p(y = n | x) = exp(−‖x − c_n‖²) / Σ_m exp(−‖x − c_m‖²) over classes that have a prototype. */
export function probabilities(x,protos){
 const d=protos.map(c=>c?-sqdist(x,c):-Infinity),m=Math.max(...d),e=d.map(v=>Math.exp(v-m)),t=e.reduce((a,v)=>a+v,0);
 return e.map(v=>v/t);
}
/** The fraction of labelled points that the prototypes classify correctly. */
export const accuracy=(points,protos)=>points.filter(p=>classify(p.x,protos)===p.y).length/points.length;

/** Everything the figure shows: support (sampled plus added), prototypes and query accuracy. */
export function figure({seed=1,shots=2,added=[]}={}){
 const {support,query}=sample(seed,{shots});
 const all=[...support,...added.map(p=>({x:clampPoint(p.x),y:p.y,added:true}))],protos=prototypes(all);
 return {support:all,query,protos,accuracy:accuracy(query,protos)};
}

/** MAML's inner step θ′ = θ − α∇L(θ). */
export const innerStep=(theta,grad,alpha)=>theta-alpha*grad;
/** For the scalar quadratic L(θ) = (θ − c)²: L′(θ) = 2(θ − c) and L″ = 2. */
export const quadGrad=(theta,c)=>2*(theta-c);
/** The MAML outer gradient d/dθ L_Q(θ′) = (1 − αL_S″) L_Q′(θ′) for quadratic support and query losses centred at
 *  cS and cQ, and the first-order version that drops the second-derivative factor. */
export function outerGradients(theta,alpha,cS,cQ){
 const t1=innerStep(theta,quadGrad(theta,cS),alpha),g=quadGrad(t1,cQ);
 return {thetaPrime:t1,maml:(1-2*alpha)*g,firstOrder:g};
}
