// Density-ratio estimation by classification, in one dimension. Samples from p = N(m, s²) are labelled 1 and samples
// from q = N(0, 1) are labelled 0; a logistic classifier D(x) = σ(w₀ + w₁x + w₂x²) is fitted by Newton's method. With
// a share π of the samples from p, the Bayes classifier has D/(1 − D) = (π/(1 − π))·p/q, so the ratio estimate is
// r̂(x) = ((1 − π)/π)·D(x)/(1 − D(x)); for balanced classes, r̂ = D/(1 − D). The true log ratio of two Gaussians is
// quadratic in x, so the classifier family contains it. Also importance weighting of q-samples to estimate a mean
// under p. Pure, no DOM; seeded samples.
import {uniform,normal} from './rng.mjs';

const LOG2PI=Math.log(2*Math.PI);
export const logNormal=(x,m,s)=>-0.5*(LOG2PI+2*Math.log(s)+((x-m)/s)**2);
/** r = ((1 − π)/π)·D/(1 − D); π = ½ (balanced classes) gives D/(1 − D). */
export const ratioFromD=(D,pi=0.5)=>((1-pi)/pi)*D/(1-D);
/** log p(x)/q(x) for p = N(m, s²) and q = N(0, 1). */
export const trueLogRatio=(x,m,s)=>logNormal(x,m,s)-logNormal(x,0,1);
/** The coefficients of that log ratio in (1, x, x²): (−ln s − m²/(2s²), m/s², ½ − 1/(2s²)). */
export const trueCoefficients=(m,s)=>[-Math.log(s)-m*m/(2*s*s),m/(s*s),0.5-1/(2*s*s)];
const sigmoid=u=>u>=0?1/(1+Math.exp(-u)):Math.exp(u)/(1+Math.exp(u));
const features=x=>[1,x,x*x];

/** nP seeded samples from p = N(m, s²) and nQ from q = N(0, 1). */
export function samples(seed,nP,nQ,m,s){
 const z=normal(uniform(seed)),xp=[],xq=[];
 for(let i=0;i<nP;i++)xp.push(m+s*z());
 for(let i=0;i<nQ;i++)xq.push(z());
 return {xp,xq};
}

/** Logistic regression on (1, x, x²) by Newton's method, with a tiny ridge penalty λ‖w‖² for numerical safety
 *  when the classes separate. Returns the weights w; D(x) = σ(w · φ(x)). */
export function fitLogistic({xp,xq},lambda=1e-6,iterations=50){
 const X=[...xp,...xq],Y=[...xp.map(()=>1),...xq.map(()=>0)],n=X.length;let w=[0,0,0];
 for(let it=0;it<iterations;it++){
  const g=[0,0,0],H=[[0,0,0],[0,0,0],[0,0,0]];
  for(let i=0;i<n;i++){
   const f=features(X[i]),p=sigmoid(f[0]*w[0]+f[1]*w[1]+f[2]*w[2]),c=p*(1-p);
   for(let a=0;a<3;a++){g[a]+=(Y[i]-p)*f[a];for(let b=0;b<3;b++)H[a][b]+=c*f[a]*f[b];}
  }
  for(let a=0;a<3;a++){g[a]-=2*lambda*n*w[a];H[a][a]+=2*lambda*n;}
  const step=solve3(H,g);w=w.map((v,a)=>v+step[a]);
  if(Math.hypot(...step)<1e-12)break;
 }
 return w;
}
function solve3(A,b){
 const M=A.map((r,i)=>[...r,b[i]]);
 for(let k=0;k<3;k++){
  let p=k;for(let i=k+1;i<3;i++)if(Math.abs(M[i][k])>Math.abs(M[p][k]))p=i;[M[k],M[p]]=[M[p],M[k]];
  for(let i=k+1;i<3;i++){const f=M[i][k]/M[k][k];for(let j=k;j<4;j++)M[i][j]-=f*M[k][j];}
 }
 const x=[0,0,0];for(let i=2;i>=0;i--){let s=M[i][3];for(let j=i+1;j<3;j++)s-=M[i][j]*x[j];x[i]=s/M[i][i];}
 return x;
}
/** The classifier's log-odds log(D/(1 − D)) = w · φ(x). */
export const logOdds=(w,x)=>features(x).reduce((s,f,i)=>s+f*w[i],0);
/** The corrected log-ratio estimate log r̂(x) = log(D/(1 − D)) + log((1 − π)/π), with π = nP/(nP + nQ). */
export const fittedLogRatio=(w,x,nP,nQ)=>logOdds(w,x)+Math.log(nQ/nP);

/** Self-normalized importance-weighted mean of h under p from samples of q, with weights exp(logRatio(x)), and the
 *  effective sample size (Σw)²/Σw². */
export function importanceMean(xq,logRatio,h=x=>x){
 const lw=xq.map(logRatio),top=Math.max(...lw),w=lw.map(v=>Math.exp(v-top)),sw=w.reduce((a,b)=>a+b,0);
 return {mean:xq.reduce((s,x,i)=>s+w[i]*h(x),0)/sw,ess:sw*sw/w.reduce((s,v)=>s+v*v,0)};
}
