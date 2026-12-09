// Imitation from human data: the expertise-weighted cloned action (the practice question) against a direct
// minimization of the weighted squared loss; the 2 × 2 eigenvector against power iteration; the learned direction
// against the true tangent of the demonstrated arcs; and joystick rollouts that follow the demonstrations.
import test from 'node:test';
import assert from 'node:assert/strict';
import {weightedAction,demonstrations,topEigen,latentMap,decode,rollout,figure,DEFAULTS} from '../site/lessons/robot-learning-model.mjs';
import {uniform} from '../site/lessons/rng.mjs';

const close=(a,b,tol)=>assert.ok(Math.abs(a-b)<=tol,`${a} vs ${b}`);
const angle=p=>Math.atan2(p[1],p[0]);
const unwrap=(a,b)=>{let d=b-a;while(d>Math.PI)d-=2*Math.PI;while(d<-Math.PI)d+=2*Math.PI;return d;};

test('practice: expertise weights 0.8 and 0.2 on actions 1 and 0 give the cloned action 0.8',()=>{
 close(weightedAction([0.8,0.2],[1,0]),0.8,1e-12);
});

test('the weighted average minimizes the weighted squared loss (checked by a fine grid search)',()=>{
 const rand=uniform(9);
 for(let t=0;t<5;t++){
  const w=[rand(),rand(),rand(),rand()],a=[rand()*4-2,rand()*4-2,rand()*4-2,rand()*4-2];
  const loss=x=>w.reduce((s,wi,i)=>s+wi*(x-a[i])**2,0);
  let best=-3;for(let x=-3;x<=3;x+=1e-4)if(loss(x)<loss(best))best=x;
  close(weightedAction(w,a),best,2e-4);
 }
 // Vector actions are averaged coordinate by coordinate; scaling all weights changes nothing.
 assert.deepEqual(weightedAction([1,3],[[0,4],[4,0]]),[3,1]);
 close(weightedAction([2,6],[1,5]),weightedAction([1,3],[1,5]),1e-15);
});

test('the closed-form top eigenvector agrees with power iteration',()=>{
 const rand=uniform(4);
 for(let t=0;t<20;t++){
  const a=rand()*3,b=rand()*2-1,c=rand()*3,M=[[a,b],[b,c]],{vector,values}=topEigen(M);
  let v=[1,0.3];for(let i=0;i<2000;i++){const n=[a*v[0]+b*v[1],b*v[0]+c*v[1]],s=Math.hypot(...n);v=[n[0]/s,n[1]/s];}
  if(values[0]-values[1]<1e-3)continue;
  close(Math.abs(vector[0]*v[0]+vector[1]*v[1]),1,1e-9);
  close(values[0]+values[1],a+c,1e-12);close(values[0]*values[1],a*c-b*b,1e-12);
 }
});

test('near the demonstrations the learned direction is the counterclockwise tangent and explains most of the motion',()=>{
 const {pairs}=demonstrations();
 for(let k=0;k<12;k++){
  const th=k*Math.PI/6,r=2.1,s=[r*Math.cos(th),r*Math.sin(th)],L=latentMap(s,pairs);
  assert.ok(L,`no map at angle ${th}`);
  const tangent=[-Math.sin(th),Math.cos(th)];
  assert.ok(L.u[0]*tangent[0]+L.u[1]*tangent[1]>Math.cos(10*Math.PI/180),`direction at angle ${th.toFixed(2)}`);
  assert.ok(L.explained>0.9,String(L.explained));
  close(Math.hypot(...L.u),1,1e-12);
 }
 // Far from the data there is no map, and the joystick does nothing.
 assert.equal(latentMap([0,0],pairs),null);
 assert.deepEqual(decode([0,0],1,pairs),[0,0]);
});

test('holding the joystick forward moves counterclockwise along the ring, back reverses it, and zero stays still',()=>{
 const {pairs}=demonstrations(),s0=DEFAULTS.start,r0=Math.hypot(...s0);
 const fwd=rollout(s0,Array(25).fill(1),pairs),back=rollout(s0,Array(25).fill(-1),pairs);
 let turn=0;for(let i=1;i<fwd.length;i++){const d=unwrap(angle(fwd[i-1]),angle(fwd[i]));assert.ok(d>0);turn+=d;}
 assert.ok(turn>1.2,String(turn));
 for(const p of [...fwd,...back])assert.ok(Math.abs(Math.hypot(...p)-r0)<0.35,String(Math.hypot(...p)));
 assert.ok(unwrap(angle(s0),angle(back.at(-1)))<-1.2);
 assert.deepEqual(rollout(s0,[0,0,0],pairs).at(-1),s0);
 // The motion scales with z.
 const a1=decode(s0,1,pairs),a5=decode(s0,0.5,pairs);
 close(a5[0],a1[0]/2,1e-12);close(a5[1],a1[1]/2,1e-12);
 assert.deepEqual(figure({seed:5}),figure({seed:5}));
});

test('worked example: three demonstrators with weights 0.6, 0.3, 0.1 and actions 1, 0.5, −1',()=>{
 close(weightedAction([0.6,0.3,0.1],[1,0.5,-1]),0.65,1e-12);
 close(weightedAction([1,1,1],[1,0.5,-1]),1/6,1e-12);
});
