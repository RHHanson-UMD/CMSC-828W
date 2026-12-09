// The optimal discriminator and the divergences behind GAN training, for two 1-D Gaussian densities: the data
// p_data = N(1, 1) and a generator p_g = N(m, s²). D*(x) = p_data(x)/(p_data(x) + p_g(x)); the Jensen–Shannon
// divergence and C(G) = −log 4 + 2·JSD by Simpson integration on a grid; the 1-Wasserstein distance as the integral of
// |F_data − F_g|, with the distribution functions accumulated from the densities. Also the same quantities for
// distributions on a finite set. Natural logarithms throughout. Pure, no DOM.

export const DATA={mean:1,sd:1};
export const pdf=(x,{mean,sd})=>Math.exp(-0.5*((x-mean)/sd)**2)/(sd*Math.sqrt(2*Math.PI));
/** D*(x) = p_data/(p_data + p_g); ½ where both densities vanish. */
export const dStar=(pd,pg)=>pd+pg>0?pd/(pd+pg):0.5;
/** a log a/b with the convention 0 log 0/b = 0. */
const xlog=(a,b)=>a>0?a*Math.log(a/b):0;

/** A grid covering both densities (eight standard deviations beyond each mean), with an even number of panels. */
export function grid(g,data=DATA,n=4000){
 const lo=Math.min(data.mean-8*data.sd,g.mean-8*g.sd),hi=Math.max(data.mean+8*data.sd,g.mean+8*g.sd),xs=[];
 for(let i=0;i<=n;i++)xs.push(lo+(hi-lo)*i/n);
 return xs;
}
const simpson=(xs,ys)=>{const n=xs.length-1,h=(xs[n]-xs[0])/n;let s=ys[0]+ys[n];for(let i=1;i<n;i++)s+=(i%2?4:2)*ys[i];return s*h/3;};

/** JSD(p_data ‖ p_g) = ½ KL(p_data ‖ M) + ½ KL(p_g ‖ M), M = ½(p_data + p_g); between 0 and ln 2. */
export function jsd(g,data=DATA){
 const xs=grid(g,data);
 return simpson(xs,xs.map(x=>{const a=pdf(x,data),b=pdf(x,g),m=(a+b)/2;return m>0?0.5*xlog(a,m)+0.5*xlog(b,m):0;}));
}
/** The value at the optimal discriminator, C(G) = max_D V(D, G) = −log 4 + 2·JSD(p_data ‖ p_g). */
export const cOfG=(g,data=DATA)=>-Math.log(4)+2*jsd(g,data);
/** W1 = ∫ |F_data(x) − F_g(x)| dx, with each F accumulated from its density by the trapezoid rule. */
export function w1(g,data=DATA,n=20000){
 const xs=grid(g,data,n),h=xs[1]-xs[0];let Fa=0,Fb=0,s=0,pa=pdf(xs[0],data),pb=pdf(xs[0],g),prev=0;
 for(let i=1;i<xs.length;i++){
  const a=pdf(xs[i],data),b=pdf(xs[i],g);Fa+=h*(a+pa)/2;Fb+=h*(b+pb)/2;pa=a;pb=b;
  const d=Math.abs(Fa-Fb);s+=h*(d+prev)/2;prev=d;
 }
 return s;
}

/** For distributions p, q on a finite set: D* at each point, JSD, and V(D*, G) = Σ p log D* + Σ q log(1 − D*). */
export const dStarDiscrete=(p,q)=>p.map((a,i)=>dStar(a,q[i]));
export function jsdDiscrete(p,q){let s=0;for(let i=0;i<p.length;i++){const m=(p[i]+q[i])/2;s+=0.5*xlog(p[i],m)+0.5*xlog(q[i],m);}return s;}
export function valueDiscrete(p,q){
 const d=dStarDiscrete(p,q);let s=0;
 for(let i=0;i<p.length;i++){if(p[i]>0)s+=p[i]*Math.log(d[i]);if(q[i]>0)s+=q[i]*Math.log(1-d[i]);}
 return s;
}

/** Curves for the figure on [lo, hi]: both densities and D*. */
export function curves(g,lo=-5,hi=7,n=361,data=DATA){
 const out={x:[],data:[],gen:[],d:[]};
 for(let i=0;i<n;i++){const x=lo+(hi-lo)*i/(n-1),a=pdf(x,data),b=pdf(x,g);out.x.push(x);out.data.push(a);out.gen.push(b);out.d.push(dStar(a,b));}
 return out;
}
