// The MAML inner step on L(θ) = (θ − 2)² (the practice question), the outer gradient against a central difference of
// the composed loss L_Q(θ − αL_S′(θ)), prototypes against means computed separately, nearest-prototype classification
// against the equivalent linear rule argmax 2c_nᵀx − ‖c_n‖², softmax probabilities, the figure's added points and
// query accuracy, and the worked example.
import test from 'node:test';
import assert from 'node:assert/strict';
import {innerStep,quadGrad,outerGradients,prototypes,classify,probabilities,accuracy,sample,figure,sqdist} from '../site/lessons/meta-learning-model.mjs';

const close=(a,b,tol)=>assert.ok(Math.abs(a-b)<=tol,`${a} vs ${b}`);

test('practice: L(θ) = (θ − 2)², α = 0.25, θ = 0 gives gradient −4 and θ′ = 1',()=>{
 const L=t=>(t-2)**2,h=1e-6,g=(L(h)-L(-h))/(2*h);
 close(g,-4,1e-8);close(quadGrad(0,2),-4,0);
 assert.equal(innerStep(0,quadGrad(0,2),0.25),1);
 close(L(1),1,0);
});

test('the MAML outer gradient matches a central difference of the loss after the inner step',()=>{
 for(const [theta,alpha,cS,cQ] of [[1,0.1,3,3.5],[0,0.25,2,-1],[2.5,0.4,-1,1]]){
  const after=t=>(t-alpha*2*(t-cS)-cQ)**2,h=1e-6,num=(after(theta+h)-after(theta-h))/(2*h);
  const o=outerGradients(theta,alpha,cS,cQ);
  close(o.maml,num,1e-6);
  close(o.firstOrder,2*(o.thetaPrime-cQ),1e-12);
 }
});

test('prototypes are the class means of the support points',()=>{
 const {support}=sample(4,{shots:4}),P=prototypes(support);
 for(let c=0;c<3;c++){
  const xs=support.filter(p=>p.y===c).map(p=>p.x);assert.equal(xs.length,4);
  let sx=0,sy=0;for(const [x,y] of xs){sx+=x;sy+=y;}
  close(P[c][0],sx/4,1e-12);close(P[c][1],sy/4,1e-12);
 }
 assert.deepEqual(prototypes([{x:[1,1],y:0}]),[[1,1],null,null]);
});

test('nearest prototype in squared distance equals the linear rule argmax 2cᵀx − ‖c‖²',()=>{
 const P=prototypes(sample(5,{shots:3}).support);
 for(let i=-40;i<=40;i+=3)for(let j=-40;j<=40;j+=3){
  const x=[i/10,j/10],lin=P.map(c=>2*(c[0]*x[0]+c[1]*x[1])-(c[0]**2+c[1]**2));
  assert.equal(classify(x,P),lin.indexOf(Math.max(...lin)));
  const p=probabilities(x,P);close(p.reduce((a,v)=>a+v,0),1,1e-12);
  assert.equal(p.indexOf(Math.max(...p)),classify(x,P));
 }
});

test('added support points move the prototypes; query accuracy is the fraction classified correctly',()=>{
 const base=figure({seed:1,shots:1}),more=figure({seed:1,shots:1,added:[{x:[3,3],y:0}]});
 assert.equal(more.support.length,base.support.length+1);
 const old=base.protos[0];close(more.protos[0][0],(old[0]+3)/2,1e-12);close(more.protos[0][1],(old[1]+3)/2,1e-12);
 const q=base.query;let right=0;for(const p of q){const d=base.protos.map(c=>sqdist(p.x,c));if(d.indexOf(Math.min(...d))===p.y)right++;}
 close(base.accuracy,right/q.length,1e-15);
 close(accuracy(q,base.protos),base.accuracy,0);
 // Points are clamped to the plotted square.
 assert.deepEqual(figure({added:[{x:[9,-9],y:2}]}).support.at(-1).x,[4,-4]);
 assert.deepEqual(sample(2),sample(2));
});

test('worked example: one MAML step and one prototype classification',()=>{
 const o=outerGradients(1,0.1,3,3.5);
 close(o.thetaPrime,1.4,1e-12);close(o.maml,-3.36,1e-12);close(o.firstOrder,-4.2,1e-12);
 const P=prototypes([{x:[0,0],y:0},{x:[2,0],y:0},{x:[0,3],y:1},{x:[2,5],y:1}],2);
 assert.deepEqual(P,[[1,0],[1,4]]);
 assert.equal(sqdist([2,1],P[0]),2);assert.equal(sqdist([2,1],P[1]),10);
 assert.equal(classify([2,1],P),0);
 close(probabilities([2,1],P)[0],1/(1+Math.exp(-8)),1e-12);close(probabilities([2,1],P)[0],0.99966,5e-6);
});
