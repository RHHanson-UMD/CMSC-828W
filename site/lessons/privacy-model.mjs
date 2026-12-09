// One step of differentially private SGD (DP-SGD) on seeded two-dimensional per-example gradients: clip each gradient
// to norm at most C, sum, add Gaussian noise of standard deviation σC to each coordinate, and divide by the batch size.
// Also the exact privacy curve of a single Gaussian release, used to report the ε of one noisy sum on its own (no
// subsampling, no composition over steps). Seeded, pure, no DOM.
import {uniform,normal} from './rng.mjs';

export const DEFAULTS={seed:4,noiseSeed:1,C:1,sigma:1,delta:1e-5,n:12};

/** The clipping factor min(1, C/‖g‖); a zero gradient is left alone. */
export function clipFactor(g,C){const n=Math.hypot(...g);return n>C?C/n:1;}
export const clip=(g,C)=>{const f=clipFactor(g,C);return g.map(x=>f*x);};

/** Seeded per-example gradients: most near a common direction, a few large and pointing elsewhere. */
export function perExample(seed=DEFAULTS.seed,n=DEFAULTS.n){
 const z=normal(uniform(seed)),out=[];
 for(let i=0;i<n;i++){
  if(i%5===4)out.push([-2.2+0.5*z(),2+0.5*z()]);
  else out.push([0.9+0.45*z(),0.5+0.45*z()]);
 }
 return out;
}

/** One DP-SGD gradient: per-example clipping, sum, Gaussian noise N(0, σ²C²) per coordinate, divided by B. */
export function privateGradient(grads,C,sigma,noiseSeed=DEFAULTS.noiseSeed){
 const z=normal(uniform(noiseSeed)),B=grads.length,clipped=grads.map(g=>clip(g,C));
 const sum=[0,1].map(d=>clipped.reduce((t,g)=>t+g[d],0)),noise=[sigma*C*z(),sigma*C*z()];
 return {clipped,sum,noise,noisy:[(sum[0]+noise[0])/B,(sum[1]+noise[1])/B],
  clippedMean:[sum[0]/B,sum[1]/B],trueMean:[0,1].map(d=>grads.reduce((t,g)=>t+g[d],0)/B),
  noiseStd:sigma*C/B,count:grads.filter(g=>Math.hypot(...g)>C).length};
}

/** Standard normal upper tail P(Z ≥ t) for t ≥ 0: a power series up to 3, a continued fraction beyond, so small
 *  tails keep their relative accuracy. */
function upper(t){
 const pdf=Math.exp(-t*t/2)/Math.sqrt(2*Math.PI);
 if(t<3){let term=t,sum=t;for(let k=1;k<200;k++){term*=t*t/(2*k+1);sum+=term;}return 0.5-pdf*sum;}
 let f=0;for(let k=80;k>=1;k--)f=k/(t+f);return pdf/(t+f);
}
/** Standard normal CDF. */
export const Phi=x=>x<0?upper(-x):1-upper(x);

/** The smallest δ for which one release of a query with sensitivity Δ plus N(0, s²) noise is (ε, δ)-DP, with
 *  μ = Δ/s: δ(ε) = Φ(−ε/μ + μ/2) − e^ε Φ(−ε/μ − μ/2). In DP-SGD, Δ = C and s = σC, so μ = 1/σ. */
export function gaussianDelta(eps,mu){return Phi(-eps/mu+mu/2)-Math.exp(eps)*Phi(-eps/mu-mu/2);}

/** The ε at which one Gaussian release with μ = 1/σ meets the given δ (bisection on the decreasing δ(ε)). */
export function epsilonFor(delta,sigma){
 const mu=1/sigma;let lo=0,hi=1;
 if(gaussianDelta(0,mu)<=delta)return 0;
 while(gaussianDelta(hi,mu)>delta)hi*=2;
 for(let i=0;i<200;i++){const mid=(lo+hi)/2;if(gaussianDelta(mid,mu)>delta)lo=mid;else hi=mid;}
 return hi;
}

/** The classical calibration of the Gaussian mechanism: noise multiplier √(2 ln(1.25/δ))/ε, valid for 0 < ε < 1. */
export const classicalSigma=(eps,delta)=>Math.sqrt(2*Math.log(1.25/delta))/eps;

/** Everything the figure shows. */
export function figure({C=DEFAULTS.C,sigma=DEFAULTS.sigma,seed=DEFAULTS.seed,noiseSeed=DEFAULTS.noiseSeed}={}){
 const grads=perExample(seed),step=privateGradient(grads,C,sigma,noiseSeed);
 return {grads,C,sigma,...step,epsilon:sigma>0?epsilonFor(DEFAULTS.delta,sigma):Infinity};
}
