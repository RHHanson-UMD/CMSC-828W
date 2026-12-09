// A one-dimensional variational autoencoder whose terms all have closed forms. Prior p(z) = N(0, 1), decoder
// p(x | z) = N(x; z, S2), encoder q(z | x) = N(μ, σ²). Gives the Gaussian KL ½(μ² + σ² − 1 − ln σ²), the
// reconstruction term, the ELBO and its β-weighted form, the exact evidence log p(x) = log N(x; 0, 1 + S2), the exact
// posterior and the gap KL(q ‖ p(z | x)), the maximizer of the β-weighted objective, and a seeded Monte Carlo ELBO
// through the reparameterization z = μ + σε. Pure, no DOM.
import {uniform,normal} from './rng.mjs';

export const S2=1;
const LOG2PI=Math.log(2*Math.PI);

/** log N(x; m, v) for variance v. */
export const logNormal=(x,m,v)=>-0.5*(LOG2PI+Math.log(v)+(x-m)**2/v);
export const normalPdf=(x,m,v)=>Math.exp(logNormal(x,m,v));
/** KL(N(μ, σ²) ‖ N(0, 1)) = ½(μ² + σ² − 1 − ln σ²). */
export const klStd=(mu,sigma)=>0.5*(mu*mu+sigma*sigma-1-Math.log(sigma*sigma));
/** KL(N(m1, v1) ‖ N(m2, v2)) for variances v1, v2. */
export const klGauss=(m1,v1,m2,v2)=>0.5*(Math.log(v2/v1)+(v1+(m1-m2)**2)/v2-1);
/** E_q[log p(x | z)] for q = N(μ, σ²): −½ ln(2π S2) − ((x − μ)² + σ²)/(2 S2). */
export const reconstruction=(x,mu,sigma)=>-0.5*(LOG2PI+Math.log(S2))-((x-mu)**2+sigma*sigma)/(2*S2);
/** The objective E_q[log p(x | z)] − β KL(q ‖ p(z)); β = 1 gives the ELBO. */
export const elbo=(x,mu,sigma,beta=1)=>reconstruction(x,mu,sigma)-beta*klStd(mu,sigma);
/** log p(x) = log N(x; 0, 1 + S2). */
export const logEvidence=x=>logNormal(x,0,1+S2);
/** The exact posterior p(z | x) = N(x/(1 + S2), S2/(1 + S2)), as a mean and a standard deviation. */
export const posterior=x=>({mean:x/(1+S2),sd:Math.sqrt(S2/(1+S2))});
/** The gap log p(x) − ELBO = KL(q ‖ p(z | x)). */
export const gap=(x,mu,sigma)=>{const p=posterior(x);return klGauss(mu,sigma*sigma,p.mean,p.sd*p.sd);};
/** The encoder that maximizes the β-weighted objective: μ = x/(1 + β S2), σ² = β S2/(1 + β S2). */
export const bestEncoder=(x,beta=1)=>({mu:x/(1+beta*S2),sigma:Math.sqrt(beta*S2/(1+beta*S2))});

/** Monte Carlo ELBO from n reparameterized draws z = μ + σε, ε ∼ N(0, 1), each scored by
 *  log p(x | z) + log p(z) − log q(z | x), and its standard error. */
export function mcElbo(x,mu,sigma,n=100,seed=1){
 const eps=normal(uniform(seed)),v=[];
 for(let i=0;i<n;i++){const z=mu+sigma*eps();v.push(logNormal(x,z,S2)+logNormal(z,0,1)-logNormal(z,mu,sigma*sigma));}
 const m=v.reduce((a,b)=>a+b,0)/n,s2=v.reduce((a,b)=>a+(b-m)**2,0)/(n-1);
 return {value:m,se:Math.sqrt(s2/n)};
}

/** Curves for the figure: the prior, the exact posterior and the encoder's density on a grid of z. */
export function densities(x,mu,sigma,lo=-4,hi=4,n=321){
 const p=posterior(x),out={z:[],prior:[],post:[],q:[]};
 for(let i=0;i<n;i++){const z=lo+(hi-lo)*i/(n-1);out.z.push(z);out.prior.push(normalPdf(z,0,1));out.post.push(normalPdf(z,p.mean,p.sd*p.sd));out.q.push(normalPdf(z,mu,sigma*sigma));}
 return out;
}
