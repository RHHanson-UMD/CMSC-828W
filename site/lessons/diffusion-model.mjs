// The forward (noising) process of a diffusion model on seeded 1-D two-mode data. A variance schedule β₁, …, β_T
// gives α_t = 1 − β_t and ᾱ_t = α₁⋯α_t, and q(x_t | x₀) = N(√ᾱ_t x₀, (1 − ᾱ_t)), so x_t = √ᾱ_t x₀ + √(1 − ᾱ_t) ε.
// Each sample keeps one seeded ε, so moving t moves every point smoothly. Also the exact marginal density of x_t (a
// two-component Gaussian mixture), its score, and a histogram. Pure, no DOM.
import {uniform,normal} from './rng.mjs';

export const T=1000;
/** The data: an equal mixture of N(−2, 0.4²) and N(1.5, 0.6²). */
export const MODES=[{w:0.5,mean:-2,sd:0.4},{w:0.5,mean:1.5,sd:0.6}];

/** β_t rising linearly from b0 to b1 over t = 1, …, T; arrays indexed by t, with ᾱ₀ = 1. */
export function schedule(steps=T,b0=1e-4,b1=0.02){
 const beta=[0],alpha=[1],alphaBar=[1];
 for(let t=1;t<=steps;t++){const b=steps>1?b0+(b1-b0)*(t-1)/(steps-1):b0;beta.push(b);alpha.push(1-b);alphaBar.push(alphaBar[t-1]*(1-b));}
 return {beta,alpha,alphaBar};
}
export const signalScale=ab=>Math.sqrt(ab);
/** The standard deviation of the added noise, √(1 − ᾱ_t). */
export const noiseStd=ab=>Math.sqrt(1-ab);
export const snr=ab=>ab/(1-ab);

/** n seeded clean samples x₀ from the two modes, each with its own noise draw ε. */
export function sample(seed=1,n=3000){
 const r=uniform(seed),z=normal(r),x0=[],eps=[];
 for(let i=0;i<n;i++){const m=r()<MODES[0].w?MODES[0]:MODES[1];x0.push(m.mean+m.sd*z());eps.push(z());}
 return {x0,eps};
}
/** x_t = √ᾱ_t x₀ + √(1 − ᾱ_t) ε for every sample. */
export const noised=({x0,eps},ab)=>x0.map((x,i)=>Math.sqrt(ab)*x+Math.sqrt(1-ab)*eps[i]);

const npdf=(x,m,v)=>Math.exp(-0.5*(x-m)**2/v)/Math.sqrt(2*Math.PI*v);
/** The marginal density of x_t: Σ w N(x; √ᾱ m, ᾱ s² + 1 − ᾱ). */
export const marginal=(x,ab)=>MODES.reduce((s,{w,mean,sd})=>s+w*npdf(x,Math.sqrt(ab)*mean,ab*sd*sd+1-ab),0);
/** The score ∂/∂x log q_t(x) of that marginal. */
export function score(x,ab){
 let num=0,den=0;
 for(const {w,mean,sd} of MODES){const m=Math.sqrt(ab)*mean,v=ab*sd*sd+1-ab,p=w*npdf(x,m,v);num+=p*(m-x)/v;den+=p;}
 return num/den;
}
/** A density histogram of xs on [lo, hi] in `bins` equal bins: {lo, hi, count, density} per bin. */
export function histogram(xs,lo,hi,bins){
 const w=(hi-lo)/bins,c=Array(bins).fill(0);
 for(const x of xs){const k=Math.floor((x-lo)/w);if(k>=0&&k<bins)c[k]++;else if(x===hi)c[bins-1]++;}
 return c.map((count,k)=>({lo:lo+k*w,hi:lo+(k+1)*w,count,density:count/(xs.length*w)}));
}
