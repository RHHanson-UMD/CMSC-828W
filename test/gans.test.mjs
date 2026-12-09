// D* against a brute-force maximization of a log D + b log(1 − D); C(G) = −log 4 + 2·JSD against a direct integration
// of the value V(D*, G); the JSD limits; W1 against the closed form E|Y| for Y = (m − 1) + (s − 1)Z, using the
// quantile coupling; and the worked example on a three-point set.
import test from 'node:test';
import assert from 'node:assert/strict';
import {DATA,dStar,jsd,cOfG,w1,dStarDiscrete,jsdDiscrete,valueDiscrete,curves} from '../site/lessons/gans-model.mjs';

const close=(a,b,tol)=>assert.ok(Math.abs(a-b)<=tol,`${a} vs ${b}`);
const density=(x,m,s)=>Math.exp(-((x-m)**2)/(2*s*s))/Math.sqrt(2*Math.PI*s*s);
/** ∫ f over [a, b] by composite Simpson's rule. */
function simpson(f,a,b,n=30000){const h=(b-a)/n;let t=f(a)+f(b);for(let i=1;i<n;i++)t+=(i%2?4:2)*f(a+i*h);return t*h/3;}
/** argmax over D in (0, 1) of a log D + b log(1 − D), on a grid of step 1e-5. */
function argmaxD(a,b){let best=-Infinity,arg=0;for(let i=1;i<100000;i++){const d=i/1e5,v=a*Math.log(d)+b*Math.log(1-d);if(v>best){best=v;arg=d;}}return arg;}
/** V(D*, G) = ∫ p_data log D* + p_g log(1 − D*), integrated directly. */
const value=(m,s)=>simpson(x=>{const a=density(x,1,1),b=density(x,m,s);if(a+b===0)return 0;return (a>0?a*Math.log(a/(a+b)):0)+(b>0?b*Math.log(b/(a+b)):0);},-30,30);

test('practice: p_data = 0.3 and p_g = 0.1 give D* = 0.75',()=>{
 close(dStar(0.3,0.1),0.75,1e-15);
 close(argmaxD(0.3,0.1),0.75,1e-5);
});
test('D*(x) maximizes the pointwise value at every point of the figure',()=>{
 const c=curves({mean:-0.5,sd:0.7},-3,4,15);
 for(let i=0;i<c.x.length;i++)close(c.d[i],argmaxD(c.data[i],c.gen[i]),1e-5);
 close(dStar(0.2,0.6),0.25,1e-15);close(argmaxD(0.2,0.6),0.25,1e-5);
});
test('C(G) = −log 4 + 2·JSD agrees with the value V(D*, G) integrated directly',()=>{
 for(const [m,s] of [[1,1],[-1,0.6],[3,0.4],[0.2,1.8],[5,1]])close(cOfG({mean:m,sd:s}),value(m,s),1e-8);
});
test('the JSD is 0 for equal densities, grows with the mismatch, and is at most ln 2',()=>{
 close(jsd({mean:1,sd:1}),0,1e-12);
 const d=[0,0.5,1,2,4].map(m=>jsd({mean:1+m,sd:1}));
 for(let i=1;i<d.length;i++)assert.ok(d[i]>d[i-1]);
 close(jsd({mean:60,sd:1}),Math.log(2),1e-9);close(cOfG({mean:60,sd:1}),0,1e-8);
 close(cOfG({mean:1,sd:1}),-Math.log(4),1e-12);
});
test('W1 matches the closed form E|Δm + Δs Z| and keeps growing where the JSD saturates',()=>{
 /** E|Y| for Y ∼ N(a, b²): b√(2/π) e^{−a²/(2b²)} + a(1 − 2Φ(−a/b)), with Φ by integration. */
 const Phi=x=>0.5+simpson(t=>density(t,0,1),0,x,4000);
 const absMean=(a,b)=>b===0?Math.abs(a):b*Math.sqrt(2/Math.PI)*Math.exp(-a*a/(2*b*b))+a*(1-2*Phi(-a/b));
 for(const [m,s] of [[1,1],[3,1],[-1,0.6],[1,0.3],[4,1.8]])close(w1({mean:m,sd:s}),absMean(m-DATA.mean,Math.abs(s-DATA.sd)),2e-6);
 close(w1({mean:31,sd:1}),30,1e-6);close(w1({mean:61,sd:1}),60,1e-6);
 close(jsd({mean:31,sd:1}),jsd({mean:61,sd:1}),1e-9);
});
test('worked example: p_data = (½, ½, 0) and p_g = (0, ½, ½) on three points',()=>{
 const p=[0.5,0.5,0],q=[0,0.5,0.5];
 assert.deepEqual(dStarDiscrete(p,q),[1,0.5,0]);
 close(jsdDiscrete(p,q),0.5*Math.log(2),1e-15);
 close(valueDiscrete(p,q),-Math.log(2),1e-15);
 close(valueDiscrete(p,q),-Math.log(4)+2*jsdDiscrete(p,q),1e-15);
 close(-Math.log(2),-0.6931,1e-4);
});
