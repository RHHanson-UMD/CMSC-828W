// Gradient descent, momentum and Adam on f(x, y) = ½(x² + 25y²), checked against closed forms and hand-computed steps.
import test from 'node:test';
import assert from 'node:assert/strict';
import {gd,momentum,adam,f,maxStableStep,START} from '../site/lessons/dl-optimization-model.mjs';

const close=(a,b,tol=1e-9)=>assert.ok(Math.abs(a-b)<=tol,`${a} vs ${b}`);

test('gradient descent multiplies x by (1 − η) and y by (1 − 25η) every step',()=>{
 const eta=0.03,path=gd(eta,40,[-2.5,1]);
 for(const t of [1,7,40]){close(path[t][0],-2.5*(1-eta)**t);close(path[t][1],(1-25*eta)**t);}
});
test('the largest stable step for curvature 25 is 2/25 = 0.08: just above it gradient descent diverges, just below it converges',()=>{
 close(maxStableStep(25),0.08,1e-12);
 assert.ok(Math.abs(gd(0.081,200,[0,1]).at(-1)[1])>1);
 assert.ok(Math.abs(gd(0.079,200,[0,1]).at(-1)[1])<0.01);
 close(Math.abs(gd(0.08,200,[0,1]).at(-1)[1]),1,1e-9);
});
test('worked example: two momentum steps on y with η = 0.02 and β = 0.9 give 0.5 then −0.2',()=>{
 const path=momentum(0.02,0.9,2,[0,1]);
 close(path[1][1],0.5);close(path[2][1],-0.2);close(path[2][0],0);
});
test('Adam moves every coordinate by almost exactly η on its first step',()=>{
 const p=adam(0.05,1,START)[1];
 close(p[0],-2.45,1e-8);close(p[1],0.95,1e-8);
});
test('on the ill-conditioned quadratic, momentum gets further than gradient descent with the same small step',()=>{
 assert.ok(f(momentum(0.01,0.9,60).at(-1))<f(gd(0.01,60).at(-1))/10);
});
