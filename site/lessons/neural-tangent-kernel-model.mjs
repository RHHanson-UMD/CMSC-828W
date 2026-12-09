// A two-layer network on scalar inputs in the neural-tangent scaling, f(x; θ) = (1/√m) Σ_j a_j relu(w_j x + b_j),
// trained by full-batch gradient descent on seeded synthetic data. Pure, no DOM.
import {uniform,normal} from './rng.mjs';

export const WIDTHS=[16,32,64,128,256,512,1024,2048,4096];
/** The training set: six inputs spread over [−1, 1] with targets on a smooth curve. */
export const DATA={x:[-1,-0.6,-0.2,0.2,0.6,1],y:[-0.4,0.3,0.6,0.2,-0.3,0.1]};

const relu=z=>z>0?z:0;

/** Parameters drawn independently from N(0, 1): first-layer weights w, biases b and output weights a. */
export function init(m,seed){const z=normal(uniform(seed));return {w:Array.from({length:m},z),b:Array.from({length:m},z),a:Array.from({length:m},z)};}

export function output(params,x){const {w,b,a}=params,m=w.length;let s=0;for(let j=0;j<m;j++)s+=a[j]*relu(w[j]*x+b[j]);return s/Math.sqrt(m);}

/** ∇θ f(x; θ), as {w, b, a} arrays. relu′(0) is taken as 0. */
export function gradient(params,x){
 const {w,b,a}=params,m=w.length,c=1/Math.sqrt(m),g={w:new Array(m),b:new Array(m),a:new Array(m)};
 for(let j=0;j<m;j++){const pre=w[j]*x+b[j],on=pre>0?1:0;g.a[j]=c*relu(pre);g.w[j]=c*a[j]*on*x;g.b[j]=c*a[j]*on;}
 return g;
}

/** The neural tangent kernel Θ(x, x′) = ∇θf(x)·∇θf(x′) at the given parameters. */
export function ntk(params,x,x2){
 const g=gradient(params,x),h=gradient(params,x2);let s=0;
 for(const k of ['w','b','a'])for(let j=0;j<g[k].length;j++)s+=g[k][j]*h[k][j];
 return s;
}

/** Training loss L(θ) = (1/2n) Σ_i (f(x_i; θ) − y_i)². */
export const loss=(params,data=DATA)=>data.x.reduce((s,x,i)=>s+(output(params,x)-data.y[i])**2,0)/(2*data.x.length);

const norm=p=>Math.sqrt(['w','b','a'].reduce((s,k)=>s+p[k].reduce((t,v)=>t+v*v,0),0));

/** Gradient descent with step η for the given number of steps. Returns the final parameters, the loss before and
 *  after, and the relative change ‖θ_T − θ_0‖ / ‖θ_0‖. The loops are written out for speed; `gradient` above is the
 *  same derivative, one input at a time. */
export function train(m,{seed=1,eta=0.5,steps=150,data=DATA}={}){
 const p0=init(m,seed),w=Float64Array.from(p0.w),b=Float64Array.from(p0.b),a=Float64Array.from(p0.a);
 const n=data.x.length,c=1/Math.sqrt(m),start=loss(p0,data),pre=new Float64Array(m*n);
 const gw=new Float64Array(m),gb=new Float64Array(m),ga=new Float64Array(m),r=new Float64Array(n);
 for(let t=0;t<steps;t++){
  for(let i=0;i<n;i++){const x=data.x[i];let s=0;for(let j=0;j<m;j++){const z=w[j]*x+b[j];pre[i*m+j]=z;if(z>0)s+=a[j]*z;}r[i]=(s*c-data.y[i])/n;}
  gw.fill(0);gb.fill(0);ga.fill(0);
  for(let i=0;i<n;i++){const x=data.x[i],ri=r[i]*c;for(let j=0;j<m;j++){const z=pre[i*m+j];if(z>0){ga[j]+=ri*z;const q=ri*a[j];gw[j]+=q*x;gb[j]+=q;}}}
  for(let j=0;j<m;j++){w[j]-=eta*gw[j];b[j]-=eta*gb[j];a[j]-=eta*ga[j];}
 }
 const params={w:[...w],b:[...b],a:[...a]};let d=0;
 for(let j=0;j<m;j++)d+=(w[j]-p0.w[j])**2+(b[j]-p0.b[j])**2+(a[j]-p0.a[j])**2;
 return {m,params,lossStart:start,lossEnd:loss(params,data),relativeChange:Math.sqrt(d)/norm(p0)};
}

/** Least-squares slope of log(change) against log(m). */
export function slope(points){
 const xs=points.map(q=>Math.log(q.m)),ys=points.map(q=>Math.log(q.relativeChange)),n=xs.length;
 const mx=xs.reduce((a,b)=>a+b,0)/n,my=ys.reduce((a,b)=>a+b,0)/n;
 return xs.reduce((s,x,i)=>s+(x-mx)*(ys[i]-my),0)/xs.reduce((s,x)=>s+(x-mx)**2,0);
}

/** The figure: one training run per width, and the fitted slope. */
export function sweep({seed=1,eta=0.5,steps=150,widths=WIDTHS}={}){
 const runs=widths.map(m=>train(m,{seed:seed*7919+m,eta,steps}));
 return {runs,slope:slope(runs)};
}
