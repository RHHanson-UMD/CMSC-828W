// Affine coupling layers. The figure's layer maps data x = (x₁, x₂) to the latent z = f(x) with z₁ = x₁ and
// z₂ = x₂·exp(s(x₁)) + t(x₁), where s(x₁) = a·tanh(x₁) and t(x₁) = b·sin(x₁). Its Jacobian is lower triangular with
// determinant exp(s(x₁)), and the inverse needs no inversion of s or t. With a standard normal base density,
// log p(x) = log N(z; 0, I) + s(x₁). A general D-dimensional coupling with any scale and shift functions is included,
// with its log-determinant Σ s. Pure, no DOM.

const LOG2PI=Math.log(2*Math.PI);
export const scale=(a,x1)=>a*Math.tanh(x1);
export const shift=(b,x1)=>b*Math.sin(x1);

/** z = f(x) for the figure's layer. */
export const forward=([x1,x2],a,b)=>[x1,x2*Math.exp(scale(a,x1))+shift(b,x1)];
/** x = f⁻¹(z): x₁ = z₁, x₂ = (z₂ − t(z₁))·exp(−s(z₁)). */
export const inverse=([z1,z2],a,b)=>[z1,(z2-shift(b,z1))*Math.exp(-scale(a,z1))];
/** ∂z/∂x = [[1, 0], [x₂ e^{s} s′(x₁) + t′(x₁), e^{s}]]. */
export function jacobian([x1,x2],a,b){
 const th=Math.tanh(x1),e=Math.exp(a*th);
 return [[1,0],[x2*e*a*(1-th*th)+b*Math.cos(x1),e]];
}
/** log |det ∂z/∂x| = s(x₁). */
export const logDet=([x1],a)=>scale(a,x1);
/** log N(z; 0, I) in any dimension. */
export const logStdNormal=z=>-0.5*z.reduce((s,v)=>s+LOG2PI+v*v,0);
/** log p_X(x) = log p_Z(f(x)) + log |det ∂f/∂x|. */
export const logDensity=(x,a,b)=>logStdNormal(forward(x,a,b))+logDet(x,a);

/** A general affine coupling on a vector of length D: the first d entries pass through, the rest become
 *  x_b ⊙ exp(s(x_a)) + t(x_a). Returns the output and log |det J| = Σ s(x_a). */
export function coupling(x,d,s,t){
 const xa=x.slice(0,d),sv=s(xa),tv=t(xa);
 return {z:[...xa,...x.slice(d).map((v,i)=>v*Math.exp(sv[i])+tv[i])],logDet:sv.reduce((a,b)=>a+b,0)};
}
export function couplingInverse(z,d,s,t){
 const za=z.slice(0,d),sv=s(za),tv=t(za);
 return [...za,...z.slice(d).map((v,i)=>(v-tv[i])*Math.exp(-sv[i]))];
}
/** |det J| of a coupling from its scales: exp(Σ s). */
export const detFromScales=s=>Math.exp(s.reduce((a,b)=>a+b,0));

/** The image under f of a grid of horizontal and vertical lines over [−lim, lim]², each a polyline of points. */
export function warpedGrid(a,b,lim=2,lines=9,steps=80){
 const out={horizontal:[],vertical:[]};
 for(let i=0;i<lines;i++){
  const c=-lim+2*lim*i/(lines-1),h=[],v=[];
  for(let j=0;j<=steps;j++){const u=-lim+2*lim*j/steps;h.push(forward([u,c],a,b));v.push(forward([c,u],a,b));}
  out.horizontal.push(h);out.vertical.push(v);
 }
 return out;
}
