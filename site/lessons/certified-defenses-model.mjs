// Randomized smoothing in one dimension. The smoothed classifier g(x) returns the class the base classifier f gives
// most often under Gaussian noise N(0, σ²); if that class has probability p_A > ½ then g is constant on the ball of
// radius R = σΦ⁻¹(p_A). Includes an accurate normal distribution function Φ and its inverse, and a seeded Monte Carlo
// estimate of p_A with a one-sided Hoeffding lower bound. Pure, no DOM.
import {uniform,normal} from './rng.mjs';

/** erfc(z) for z ≥ 0: the power series of erf for z < 3, a continued fraction evaluated forwards beyond. */
function erfcPos(z){
 if(z<3){
  let term=z,sum=z;
  for(let n=1;n<200;n++){term*=-z*z/n;const add=term/(2*n+1);sum+=add;if(Math.abs(add)<1e-17*Math.abs(sum))break;}
  return 1-2/Math.sqrt(Math.PI)*sum;
 }
 // erfc(z) = e^{−z²}/√π · 1/(z + (1/2)/(z + 1/(z + (3/2)/(z + …)))).
 const tiny=1e-300;let f=z,C=z,D=0;
 for(let k=1;k<300;k++){
  const a=k/2;D=z+a*D;if(Math.abs(D)<tiny)D=tiny;C=z+a/C;if(Math.abs(C)<tiny)C=tiny;D=1/D;const delta=C*D;f*=delta;
  if(Math.abs(delta-1)<1e-16)break;
 }
 return Math.exp(-z*z)/Math.sqrt(Math.PI)/f;
}

/** The standard normal distribution function Φ(x). */
export function normCdf(x){
 const z=Math.abs(x)/Math.SQRT2,tail=0.5*erfcPos(z);
 return x<0?tail:1-tail;
}
/** The standard normal density. */
export const normPdf=x=>Math.exp(-0.5*x*x)/Math.sqrt(2*Math.PI);

// Rational starting approximation for Φ⁻¹ (relative error about 1e-9), refined below by one Halley step.
const A=[-3.969683028665376e+01,2.209460984245205e+02,-2.759285104469687e+02,1.383577518672690e+02,-3.066479806614716e+01,2.506628277459239e+00];
const Bc=[-5.447609879822406e+01,1.615858368580409e+02,-1.556989798598866e+02,6.680131188771972e+01,-1.328068155288572e+01];
const C=[-7.784894002430293e-03,-3.223964580411365e-01,-2.400758277161838e+00,-2.549732539343734e+00,4.374664141464968e+00,2.938163982698783e+00];
const D=[7.784695709041462e-03,3.224671290700398e-01,2.445134137142996e+00,3.754408661907416e+00];
const tailStart=q=>(((((C[0]*q+C[1])*q+C[2])*q+C[3])*q+C[4])*q+C[5])/((((D[0]*q+D[1])*q+D[2])*q+D[3])*q+1);

/** Φ⁻¹(p) for 0 < p < 1 (−∞ and +∞ at 0 and 1). */
export function normInv(p){
 if(!(p>=0&&p<=1))return NaN;
 if(p===0)return -Infinity;
 if(p===1)return Infinity;
 let x;
 if(p<0.02425)x=tailStart(Math.sqrt(-2*Math.log(p)));
 else if(p>1-0.02425)x=-tailStart(Math.sqrt(-2*Math.log1p(-p)));
 else{const q=p-0.5,r=q*q;x=(((((A[0]*r+A[1])*r+A[2])*r+A[3])*r+A[4])*r+A[5])*q/(((((Bc[0]*r+Bc[1])*r+Bc[2])*r+Bc[3])*r+Bc[4])*r+1);}
 // One Halley step on e = Φ(x) − p = 0; for x > 0 e is formed as (1 − p) − Φ(−x), which keeps its precision.
 const e=x>0?(1-p)-normCdf(-x):normCdf(x)-p,u=e*Math.sqrt(2*Math.PI)*Math.exp(0.5*x*x);
 return x-u/(1+0.5*x*u);
}

/** Certified ℓ2 radius σΦ⁻¹(p_A) when p_A > ½ (null: abstain). */
export const certifiedRadius=(sigma,pA)=>pA>0.5?sigma*normInv(pA):null;
/** The radius when the runner-up probability p_B is also bounded: (σ/2)(Φ⁻¹(p_A) − Φ⁻¹(p_B)). */
export const certifiedRadius2=(sigma,pA,pB)=>pA>pB?0.5*sigma*(normInv(pA)-normInv(pB)):null;
/** ℓ1 radius for uniform noise on [−λ, λ] in every coordinate: λ(2p_A − 1). */
export const l1Radius=(lambda,pA)=>pA>0.5?lambda*(2*pA-1):null;
/** One-sided Hoeffding lower confidence bound on p from k successes in n draws, at level 1 − α. */
export const hoeffdingLower=(k,n,alpha)=>k/n-Math.sqrt(Math.log(1/alpha)/(2*n));

/** The worst-case base classifier for a given p_A at x₀: class A on the half-line x ≤ t with t = x₀ + σΦ⁻¹(p_A).
 *  The smoothed probability of A at x is then Φ((t − x)/σ). */
export const threshold=(sigma,pA,x0=0)=>x0+sigma*normInv(pA);
export const smoothedA=(x,t,sigma)=>normCdf((t-x)/sigma);

/** Everything the figure shows: the exact radius, the smoothed curve and a seeded Monte Carlo certificate. */
export function figure(sigma,pA,{x0=0,lo=-3,hi=3,points=241,n=1000,alpha=0.001,seed=1}={}){
 const t=threshold(sigma,pA,x0),R=certifiedRadius(sigma,pA);
 const curve=Array.from({length:points},(_,i)=>{const x=lo+(hi-lo)*i/(points-1);return [x,smoothedA(x,t,sigma)];});
 const z=normal(uniform(seed));let hits=0;
 for(let i=0;i<n;i++)if(x0+sigma*z()<=t)hits++;
 const pLow=hoeffdingLower(hits,n,alpha);
 return {t,R,curve,hits,n,pHat:hits/n,pLow,Rmc:certifiedRadius(sigma,pLow)};
}
