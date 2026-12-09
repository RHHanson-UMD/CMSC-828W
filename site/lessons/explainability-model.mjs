// Influence functions for 1-D linear regression ŷ = θ₀ + θ₁x with loss L(z, θ) = ½(y − θ₀ − θ₁x)², fitted by
// minimizing the mean loss over n points. Upweighting a training point z by ε changes the fit by
// dθ̂/dε = −H⁻¹∇L(z, θ̂), with H the Hessian of the mean loss, so the test loss changes at the rate
// I(z, z_test) = −∇L(z_test, θ̂)ᵀ H⁻¹ ∇L(z, θ̂) per unit ε. Removing z is ε = −1/n, so the leave-one-out change of the
// test loss is about −I/n. The figure sets that estimate against the exact change from refitting without z.
// Also the scalar influence and integrated gradients for a small model. Seeded, pure, no DOM.
import {uniform,normal} from './rng.mjs';

/** The scalar influence −g_test · g_z / H. */
export const scalarInfluence=(H,gTest,gZ)=>-gTest*gZ/H;

const feat=x=>[1,x];
/** Least squares θ̂ for the points (weights w_i, default 1): the solution of Σ w_i φ_i φ_iᵀ θ = Σ w_i φ_i y_i. */
export function fit(xs,ys,w=xs.map(()=>1)){
 let a=0,b=0,c=0,u=0,v=0;
 xs.forEach((x,i)=>{a+=w[i];b+=w[i]*x;c+=w[i]*x*x;u+=w[i]*ys[i];v+=w[i]*x*ys[i];});
 const det=a*c-b*b;
 return [(c*u-b*v)/det,(a*v-b*u)/det];
}
export const loss=(theta,x,y)=>0.5*(y-theta[0]-theta[1]*x)**2;
/** ∇_θ L(z, θ) = −(y − θᵀφ) φ. */
export const grad=(theta,x,y)=>{const r=y-theta[0]-theta[1]*x;return [-r,-r*x];};
/** H = (1/n) Σ φ_i φ_iᵀ, the Hessian of the mean loss (it does not depend on θ for squared loss). */
export function hessian(xs){
 const n=xs.length;let b=0,c=0;for(const x of xs){b+=x;c+=x*x;}
 return [[1,b/n],[b/n,c/n]];
}
const solve2=(M,g)=>{const det=M[0][0]*M[1][1]-M[0][1]*M[1][0];return [(M[1][1]*g[0]-M[0][1]*g[1])/det,(M[0][0]*g[1]-M[1][0]*g[0])/det];};

/** For every training point: the influence I on the test loss, the leave-one-out estimate −I/n, the exact change of
 *  the test loss from refitting without the point, and the point's leverage h = φᵀ(ΦᵀΦ)⁻¹φ. */
export function influences(xs,ys,test){
 const n=xs.length,theta=fit(xs,ys),H=hessian(xs),gTest=grad(theta,test.x,test.y),base=loss(theta,test.x,test.y);
 const v=solve2(H,gTest);
 return xs.map((x,i)=>{
  const gz=grad(theta,x,ys[i]),I=-(v[0]*gz[0]+v[1]*gz[1]);
  const keep=xs.map((_,j)=>j===i?0:1),loo=fit(xs,ys,keep);
  const f=feat(x),hv=solve2(H,f),leverage=(f[0]*hv[0]+f[1]*hv[1])/n;
  return {x,y:ys[i],influence:I,estimate:-I/n,exact:loss(loo,test.x,test.y)-base,leverage};
 });
}

/** Integrated gradients of f from baseline x′ to x along the straight path, by the midpoint rule with m steps. */
export function integratedGradients(gradF,x,base,m=200){
 const out=x.map(()=>0);
 for(let k=0;k<m;k++){
  const t=(k+0.5)/m,g=gradF(x.map((v,i)=>base[i]+t*(v-base[i])));
  g.forEach((v,i)=>{out[i]+=v*(x[i]-base[i])/m;});
 }
 return out;
}

export const truth=x=>0.5+1.5*x;
export const DEFAULTS={n:16,noise:0.35,movedY:3,xTest:0.8,yTest:1,seed:1};

/** Seeded training data on [−1, 1]; point 0 sits at x = 0.9 and its target is set by the figure. */
export function dataset({n=DEFAULTS.n,noise=DEFAULTS.noise,movedY=DEFAULTS.movedY,seed=DEFAULTS.seed}={}){
 const u=uniform(seed),z=normal(uniform(seed+57));
 const xs=[0.9,...Array.from({length:n-1},()=>2*u()-1)],ys=xs.map(x=>truth(x)+noise*z());
 ys[0]=movedY;
 return {xs,ys};
}

/** Everything the figure shows for the moved point's target and the test point (xTest, yTest). */
export function model({movedY=DEFAULTS.movedY,xTest=DEFAULTS.xTest,yTest=DEFAULTS.yTest,seed=DEFAULTS.seed}={}){
 const {xs,ys}=dataset({movedY,seed}),test={x:xTest,y:yTest},rows=influences(xs,ys,test);
 const worst=Math.max(...rows.map(r=>Math.abs(r.exact-r.estimate)));
 return {xs,ys,test,theta:fit(xs,ys),rows,moved:rows[0],worst,n:xs.length};
}
