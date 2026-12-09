// The InfoNCE loss against a direct evaluation of its definition (and the practice value log(1 + 3e⁻²)), its gradient
// against the softmax form and against finite differences, the mean loss against an independent computation with
// explicit unit vectors and dot products, the exact angle gradient against central differences of the loss, the
// figure's convergence to aligned positives and spread-out items, and the worked example.
import test from 'node:test';
import assert from 'node:assert/strict';
import {infoNCE,infoNCEGrad,weights,loss,gradient,step,init,stats,embed,partner} from '../site/lessons/self-supervised-model.mjs';

const close=(a,b,tol)=>assert.ok(Math.abs(a-b)<=tol,`${a} vs ${b}`);
/** The definition, term by term, with no shift. */
const direct=(sp,sn,tau)=>-Math.log(Math.exp(sp/tau)/(Math.exp(sp/tau)+sn.reduce((s,v)=>s+Math.exp(v/tau),0)));

test('practice: one positive at 2, three negatives at 0, τ = 1 gives log(1 + 3e⁻²) ≈ 0.3408',()=>{
 const L=infoNCE(2,[0,0,0],1);
 close(L,direct(2,[0,0,0],1),1e-14);
 close(L,Math.log(1+3*Math.exp(-2)),1e-14);
 close(L,0.341,0.001);
 assert.equal(L.toFixed(4),'0.3408');
});

test('InfoNCE matches its definition, including at large logits where the direct form overflows',()=>{
 for(const [sp,sn,tau] of [[0.3,[0.1,-0.4,0.9],0.5],[-1,[2,2],1],[1,[0,-1],0.1],[0.9,[0.8,0.7,0.95,0.2],0.07]])close(infoNCE(sp,sn,tau),direct(sp,sn,tau),1e-12);
 // Shifting every logit by the same amount changes nothing; with s/τ = 800 the direct form would give NaN.
 close(infoNCE(800,[799,798],1),infoNCE(2,[1,0],1),1e-12);
});

test('the loss is the cross-entropy of picking the positive, and its gradient is (p − one-hot)/τ',()=>{
 const sp=0.4,sn=[0.1,-0.3,0.7],tau=0.3,w=weights(sp,sn,tau),g=infoNCEGrad(sp,sn,tau),h=1e-6;
 close(infoNCE(sp,sn,tau),-Math.log(w.pos),1e-12);
 close(w.pos+w.neg.reduce((a,v)=>a+v,0),1,1e-12);
 close(g.pos,(infoNCE(sp+h,sn,tau)-infoNCE(sp-h,sn,tau))/(2*h),1e-7);
 sn.forEach((_,j)=>{const up=[...sn],dn=[...sn];up[j]+=h;dn[j]-=h;close(g.neg[j],(infoNCE(sp,up,tau)-infoNCE(sp,dn,tau))/(2*h),1e-7);});
});

test('the mean loss over all anchors matches an independent computation with unit vectors',()=>{
 const phi=init(3,5),z=embed(phi),tau=0.4;
 for(const v of z)close(Math.hypot(...v),1,1e-12);
 const cos=(a,b)=>a[0]*b[0]+a[1]*b[1];
 let total=0;
 for(let i=0;i<z.length;i++){
  const pos=i%2===0?i+1:i-1,negs=z.filter((_,k)=>k!==i&&k!==pos).map(v=>cos(z[i],v));
  assert.equal(partner(i),pos);
  total+=direct(cos(z[i],z[pos]),negs,tau);
 }
 close(loss(phi,tau),total/z.length,1e-12);
});

test('the angle gradient matches central differences of the loss',()=>{
 for(const [seed,tau] of [[1,0.5],[2,0.2],[5,1.3]]){
  const phi=init(seed,4),g=gradient(phi,tau),h=1e-6;
  phi.forEach((_,i)=>{const up=[...phi],dn=[...phi];up[i]+=h;dn[i]-=h;close(g[i],(loss(up,tau)-loss(dn,tau))/(2*h),1e-6);});
 }
});

test('small steps lower the loss, and the steps align positives and spread the items apart',()=>{
 let phi=init(1,6);const tau=0.5,start=loss(phi,tau);
 for(let s=0;s<200;s++){const next=step(phi,tau,0.2);assert.ok(loss(next,tau)<=loss(phi,tau)+1e-12);phi=next;}
 assert.ok(loss(phi,tau)<start);
 const st=stats(phi);
 assert.ok(st.pos>0.999,`positives ${st.pos}`);
 // For N unit vectors Σ_{a≠b} cos = ‖Σ z‖² − N ≥ −N, so the mean over item pairs is at least −1/(N − 1) = −0.2 here.
 assert.ok(st.neg>=-0.2-1e-9);close(st.neg,-0.2,1e-3);
});

test('the same seed gives the same starting embeddings',()=>{
 assert.deepEqual(init(7),init(7));assert.notDeepEqual(init(7),init(8));
});

test('worked example: s₊ = 1, negatives 0 and −1, at τ = 0.5 and τ = 1',()=>{
 close(infoNCE(1,[0,-1],0.5),Math.log(1+Math.exp(-2)+Math.exp(-4)),1e-14);
 close(infoNCE(1,[0,-1],0.5),0.1429,5e-5);
 close(infoNCE(1,[0,-1],1),0.4076,5e-5);
 const w=weights(1,[0,-1],0.5);
 close(w.pos,0.8668,5e-5);close(w.neg[0],0.1173,5e-5);close(w.neg[1],0.0159,5e-5);
 close(infoNCEGrad(1,[0,-1],0.5).pos,-0.2664,5e-5);
});
