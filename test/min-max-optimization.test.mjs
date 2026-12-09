// The GDA and extragradient steps on f(x, y) = xy against an exact rational recursion in BigInt and against complex
// multiplication (a GDA step multiplies x + iy by 1 + iη, an extragradient step by 1 − η² + iη); the squared-norm
// factors 1 + η² and 1 − η² + η⁴ checked exactly over iterated steps; alternating GDA staying bounded on a fixed
// ellipse; the practice step and the worked example.
import test from 'node:test';
import assert from 'node:assert/strict';
import {f,grad,gdaStep,egStep,altStep,run,gdaFactor,egFactor,paths,norm2} from '../site/lessons/min-max-optimization-model.mjs';

const close=(a,b,tol)=>assert.ok(Math.abs(a-b)<=tol*Math.max(1,Math.abs(b)),`${a} vs ${b}`);

/** η = p/q and a point X/D, Y/D in integers. One simultaneous GDA step: x − ηy = (qX − pY)/(qD), y + ηx = (qY + pX)/(qD). */
const gdaExact=([X,Y,D],p,q)=>[q*X-p*Y,q*Y+p*X,q*D];
/** Extragradient: lookahead (U, V)/(qD) = GDA step; then x − η·v and y + η·u over the denominator q²D. */
const egExact=([X,Y,D],p,q)=>{const U=q*X-p*Y,V=q*Y+p*X;return [q*q*X-p*V,q*q*Y+p*U,q*q*D];};
const toNum=([X,Y,D])=>[Number(X)/Number(D),Number(Y)/Number(D)];

test('the partial derivatives of xy are (y, x)',()=>{
 const h=1e-6,pt=[0.7,-1.3];
 close(grad(pt)[0],(f([pt[0]+h,pt[1]])-f([pt[0]-h,pt[1]]))/(2*h),1e-9);
 close(grad(pt)[1],(f([pt[0],pt[1]+h])-f([pt[0],pt[1]-h]))/(2*h),1e-9);
});

test('practice: one simultaneous GDA step from (1, 1) with η = 0.1 gives x = 0.9',()=>{
 const [x,y]=gdaStep([1,1],0.1);
 close(x,0.9,1e-15);close(y,1.1,1e-15);
 assert.deepEqual(toNum(gdaExact([10n,10n,10n],1n,10n)),[0.9,1.1]);
});

test('simultaneous GDA multiplies the squared norm by exactly 1 + η² at every step',()=>{
 for(const [p,q] of [[1n,10n],[3n,10n],[1n,2n],[9n,10n],[6n,5n]]){
  let s=[3n,-2n,1n],z=[3,-2];const eta=Number(p)/Number(q);
  for(let k=0;k<25;k++){
   const n=gdaExact(s,p,q);
   // (X'² + Y'²) = (q² + p²)(X² + Y²), exactly, which is the factor 1 + η² once the extra q² is divided out.
   assert.equal(n[0]**2n+n[1]**2n,(q*q+p*p)*(s[0]**2n+s[1]**2n));
   s=n;z=gdaStep(z,eta);
   const e=toNum(s);close(z[0],e[0],1e-12);close(z[1],e[1],1e-12);
  }
  close(norm2(z)/13,gdaFactor(eta)**25,1e-12);
 }
});

test('extragradient multiplies the squared norm by exactly 1 − η² + η⁴ at every step',()=>{
 for(const [p,q] of [[1n,10n],[3n,10n],[1n,2n],[9n,10n],[1n,1n],[6n,5n]]){
  let s=[3n,-2n,1n],z=[3,-2];const eta=Number(p)/Number(q);
  for(let k=0;k<25;k++){
   const n=egExact(s,p,q);
   assert.equal(n[0]**2n+n[1]**2n,(q**4n-p*p*q*q+p**4n)*(s[0]**2n+s[1]**2n));
   s=n;z=egStep(z,eta);
   const e=toNum(s);close(z[0],e[0],1e-12);close(z[1],e[1],1e-12);
  }
  close(norm2(z)/13,egFactor(eta)**25,1e-12);
 }
});

test('the paths match powers of the complex multipliers 1 + iη and 1 − η² + iη',()=>{
 const pow=(a,b,k,[x,y])=>{const r=Math.hypot(a,b)**k,t=k*Math.atan2(b,a);return [r*(x*Math.cos(t)-y*Math.sin(t)),r*(x*Math.sin(t)+y*Math.cos(t))];};
 for(const eta of [0.05,0.3,0.75,1.15]){
  const p=paths({eta,steps:40});
  p.gda.forEach((pt,k)=>{const e=pow(1,eta,k,[1,0]);close(pt[0],e[0],1e-12);close(pt[1],e[1],1e-12);});
  p.eg.forEach((pt,k)=>{const e=pow(1-eta*eta,eta,k,[1,0]);close(pt[0],e[0],1e-12);close(pt[1],e[1],1e-12);});
  close(p.gdaDist,(1+eta*eta)**20,1e-12);close(p.egDist,(1-eta*eta+eta**4)**20,1e-12);
 }
});

test('GDA always spirals out; extragradient converges exactly when 0 < η < 1',()=>{
 for(const eta of [0.05,0.2,0.5,0.95]){assert.ok(gdaFactor(eta)>1);assert.ok(egFactor(eta)<1);}
 assert.equal(egFactor(1),1);
 for(const eta of [1.05,1.2])assert.ok(egFactor(eta)>1);
 const p=paths({eta:0.3,steps:200});
 assert.ok(p.gdaDist>1e3);assert.ok(p.egDist<1e-3);
});

test('alternating GDA stays bounded and does not converge',()=>{
 for(const eta of [0.1,0.5,1.5]){
  const r=run(altStep,eta,5000,[1,0]).map(norm2);
  assert.ok(Math.max(...r)<10);assert.ok(Math.min(...r)>0.1);
 }
 // For η < 2 the quantity x² − ηxy + y² is the same after every alternating step, so the iterates stay on one ellipse.
 for(const eta of [0.25,0.5,1.5]){let z=[1,0.5];const q=([x,y])=>x*x-eta*x*y+y*y,q0=q(z);for(let k=0;k<200;k++){z=altStep(z,eta);close(q(z),q0,1e-12);}}
});

test('worked example: from (2, 1) with η = 0.5',()=>{
 assert.deepEqual(gdaStep([2,1],0.5),[1.5,2]);
 assert.deepEqual(gdaStep([1.5,2],0.5),[0.5,2.75]);
 assert.deepEqual(egStep([2,1],0.5),[1,1.75]);
 assert.equal(norm2([1.5,2]),6.25);assert.equal(6.25/5,gdaFactor(0.5));
 assert.equal(norm2([1,1.75]),4.0625);assert.equal(4.0625/5,egFactor(0.5));
});
