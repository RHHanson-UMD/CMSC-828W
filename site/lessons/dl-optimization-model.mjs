// Gradient descent, momentum and Adam on the ill-conditioned quadratic f(x, y) = ½(x² + 25y²). Pure, no DOM;
// nothing random: every trajectory is fixed by its step size, momentum and starting point.

export const CURVATURES=[1,25];
export const START=[-2.5,1];
export const f=([x,y])=>0.5*(CURVATURES[0]*x*x+CURVATURES[1]*y*y);
export const grad=([x,y])=>[CURVATURES[0]*x,CURVATURES[1]*y];

/** Gradient descent: θ ← θ − η∇f(θ). Returns the steps + 1 points visited. */
export function gd(eta,steps,start=START){
 const path=[[...start]];let t=[...start];
 for(let k=0;k<steps;k++){const g=grad(t);t=[t[0]-eta*g[0],t[1]-eta*g[1]];path.push(t);}
 return path;
}

/** Momentum: v ← βv + ∇f(θ), θ ← θ − ηv, from v = 0. */
export function momentum(eta,beta,steps,start=START){
 const path=[[...start]];let t=[...start],v=[0,0];
 for(let k=0;k<steps;k++){const g=grad(t);v=[beta*v[0]+g[0],beta*v[1]+g[1]];t=[t[0]-eta*v[0],t[1]-eta*v[1]];path.push(t);}
 return path;
}

/** Adam: first and second moment averages with bias correction, θ ← θ − η m̂ / (√ŝ + ε). */
export function adam(eta,steps,start=START,{beta1=0.9,beta2=0.999,eps=1e-8}={}){
 const path=[[...start]];let t=[...start],m=[0,0],s=[0,0];
 for(let k=1;k<=steps;k++){
  const g=grad(t);
  m=m.map((mi,i)=>beta1*mi+(1-beta1)*g[i]);
  s=s.map((si,i)=>beta2*si+(1-beta2)*g[i]*g[i]);
  const mHat=m.map(mi=>mi/(1-beta1**k)),sHat=s.map(si=>si/(1-beta2**k));
  t=t.map((ti,i)=>ti-eta*mHat[i]/(Math.sqrt(sHat[i])+eps));
  path.push(t);
 }
 return path;
}

/** The largest step size for which gradient descent on curvature λ does not diverge: |1 − ηλ| ≤ 1 ⇔ η ≤ 2/λ. */
export const maxStableStep=lambda=>2/lambda;

/** All three trajectories for the figure. */
export function trajectories({eta,beta,steps=60,start=START}){
 return {gd:gd(eta,steps,start),momentum:momentum(eta,beta,steps,start),adam:adam(eta,steps,start)};
}
