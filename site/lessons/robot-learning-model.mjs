// Imitation from human data: the expertise-weighted cloned action, and a one-dimensional latent action learned from
// two-dimensional demonstrations. The synthetic demonstrations move a point counterclockwise along arcs around the
// origin, between radii 1.6 and 2.6. At a state s the "decoder" turns a joystick value z ∈ [−1, 1] into the motion
// z · α(s) · u(s), where u(s) is the main direction of the demonstrated motions near s (the top eigenvector of their
// kernel-weighted second-moment matrix, signed to agree with the demonstrations) and α(s) their typical size along it.
// This local linear map stands in for a learned state-conditioned decoder. Seeded, pure, no DOM.
import {uniform,normal} from './rng.mjs';

export const DEFAULTS={seed:3,z:0.6,start:[2.1,0],bandwidth:0.4,demos:14,steps:40};
export const LIM=3.2;

/** Weighted behaviour cloning with a squared loss: the action minimizing Σ wᵢ‖a − aᵢ‖² is Σ wᵢaᵢ / Σ wᵢ.
 *  Actions may be numbers or vectors. */
export function weightedAction(weights,actions){
 const W=weights.reduce((t,w)=>t+w,0);
 if(!(W>0))throw new RangeError('weights must have a positive sum');
 if(typeof actions[0]==='number')return actions.reduce((t,a,i)=>t+weights[i]*a,0)/W;
 return actions[0].map((_,d)=>actions.reduce((t,a,i)=>t+weights[i]*a[d],0)/W);
}

/** Seeded demonstrations: each a counterclockwise arc of `steps` moves at a random radius and starting angle, with
 *  small noise on each move. Returns pairs {s, a} of state and action (the move made from s). */
export function demonstrations({seed=DEFAULTS.seed,demos=DEFAULTS.demos,steps=DEFAULTS.steps}={}){
 const u=uniform(seed),z=normal(uniform(seed+101)),pairs=[],paths=[];
 for(let d=0;d<demos;d++){
  const r=1.6+u(),dTheta=0.06+0.03*u();let theta=2*Math.PI*u(),s=[r*Math.cos(theta),r*Math.sin(theta)];const path=[s];
  for(let t=0;t<steps;t++){
   theta+=dTheta;
   const next=[r*Math.cos(theta)+0.02*z(),r*Math.sin(theta)+0.02*z()],a=[next[0]-s[0],next[1]-s[1]];
   pairs.push({s,a});s=next;path.push(s);
  }
  paths.push(path);
 }
 return {pairs,paths};
}

/** Top eigenpair of a symmetric 2 × 2 matrix [[a, b], [b, c]], with the eigenvalues. */
export function topEigen([[a,b],[,c]]){
 const mean=(a+c)/2,rad=Math.hypot((a-c)/2,b),l1=mean+rad,l2=mean-rad;
 let v=Math.abs(b)>1e-15?[l1-c,b]:a>=c?[1,0]:[0,1];
 const n=Math.hypot(...v);v=[v[0]/n,v[1]/n];
 return {vector:v,values:[l1,l2]};
}

/** The latent-action map at state s: direction u, scale α, the share of the local second moment along u, and the
 *  total kernel weight of nearby data. Returns null where there is too little data nearby. */
export function latentMap(s,pairs,h=DEFAULTS.bandwidth){
 let w=0,M=[[0,0],[0,0]],m=[0,0];
 for(const {s:q,a} of pairs){
  const k=Math.exp(-((s[0]-q[0])**2+(s[1]-q[1])**2)/(2*h*h));
  w+=k;m=[m[0]+k*a[0],m[1]+k*a[1]];
  M=[[M[0][0]+k*a[0]*a[0],M[0][1]+k*a[0]*a[1]],[M[1][0]+k*a[1]*a[0],M[1][1]+k*a[1]*a[1]]];
 }
 if(w<0.5)return null;
 const {vector,values}=topEigen(M);
 const sign=vector[0]*m[0]+vector[1]*m[1]<0?-1:1,u=[sign*vector[0],sign*vector[1]];
 return {u,alpha:Math.sqrt(values[0]/w),explained:values[0]/(values[0]+values[1]),weight:w};
}

/** The motion for joystick value z at state s (zero where the map is undefined). */
export function decode(s,z,pairs,h=DEFAULTS.bandwidth){
 const L=latentMap(s,pairs,h);
 return L?[z*L.alpha*L.u[0],z*L.alpha*L.u[1]]:[0,0];
}

/** Positions visited when the joystick values zs are applied in turn from s0. */
export function rollout(s0,zs,pairs,h=DEFAULTS.bandwidth){
 const path=[s0];let s=s0;
 for(const z of zs){const a=decode(s,z,pairs,h);s=[s[0]+a[0],s[1]+a[1]];path.push(s);}
 return path;
}

/** Everything the figure shows: the demonstrations, a grid of learned directions, and the path so far. */
export function figure({seed=DEFAULTS.seed,history=[],z=DEFAULTS.z}={}){
 const {pairs,paths}=demonstrations({seed});
 const path=rollout(DEFAULTS.start,history,pairs),here=path.at(-1),map=latentMap(here,pairs);
 const field=[];
 for(let i=-6;i<=6;i++)for(let j=-6;j<=6;j++){
  const p=[i*0.5,j*0.5],L=latentMap(p,pairs);
  if(L)field.push({p,u:L.u,alpha:L.alpha});
 }
 return {pairs,paths,path,here,map,action:decode(here,z,pairs),field};
}
