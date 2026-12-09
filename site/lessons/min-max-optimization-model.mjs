// Gradient descent–ascent and extragradient on the bilinear game f(x, y) = xy, where x descends and y ascends. The
// game's only equilibrium is the origin. Pure, no DOM; nothing random: every path is fixed by its step size, its
// number of steps and its starting point.

export const START=[1,0];
export const f=([x,y])=>x*y;
/** ∂f/∂x = y and ∂f/∂y = x. */
export const grad=([x,y])=>[y,x];
export const norm2=([x,y])=>x*x+y*y;

/** Simultaneous GDA: both players step from the same point, x ← x − η∂f/∂x, y ← y + η∂f/∂y. */
export function gdaStep(p,eta){const [gx,gy]=grad(p);return [p[0]-eta*gx,p[1]+eta*gy];}
/** Alternating GDA: x steps first, and y steps using the new x. */
export function altStep(p,eta){const x=p[0]-eta*grad(p)[0];return [x,p[1]+eta*grad([x,p[1]])[1]];}
/** Extragradient: a lookahead GDA step to w, then a step from the current point with the gradient taken at w. */
export function egStep(p,eta){const w=gdaStep(p,eta),[gx,gy]=grad(w);return [p[0]-eta*gx,p[1]+eta*gy];}

/** The points visited by `steps` steps of a method, start included. */
export function run(step,eta,steps,start=START){
 const path=[[...start]];let p=[...start];
 for(let k=0;k<steps;k++){p=step(p,eta);path.push(p);}
 return path;
}
/** Per-step factor on the squared distance to the origin: 1 + η² for simultaneous GDA, 1 − η² + η⁴ for extragradient. */
export const gdaFactor=eta=>1+eta*eta;
export const egFactor=eta=>1-eta*eta+eta**4;

/** Everything the figure draws: both paths and the distance to the equilibrium at the end of each. */
export function paths({eta,steps,start=START}){
 const gda=run(gdaStep,eta,steps,start),eg=run(egStep,eta,steps,start);
 return {gda,eg,gdaDist:Math.sqrt(norm2(gda.at(-1))),egDist:Math.sqrt(norm2(eg.at(-1))),gdaFactor:gdaFactor(eta),egFactor:egFactor(eta)};
}
