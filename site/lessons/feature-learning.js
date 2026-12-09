// Controller for the incremental-learning figure. The factorized model and its gradient descent live in
// feature-learning-model.mjs.
import {run,reach} from './feature-learning-model.mjs';
import {el,frame,ticks,onWidthChange,show,minus} from './plot.js';

const $=id=>document.getElementById(id),svg=$('fl-plot'),alpha=$('fl-alpha'),eta=$('fl-eta');
const DEFAULTS={alpha:-3,eta:0.05,seed:1},STEPS=400;let seed=DEFAULTS.seed;

function draw(){
 show(alpha,minus);show(eta);
 const {values}=run({alpha:10**+alpha.value,eta:+eta.value,steps:STEPS,seed});
 const t1=reach(values,0,1.5),t2=reach(values,1,0.5),last=values.at(-1);
 $('fl-t1').textContent=t1===null?'not within 400 steps':String(t1);
 $('fl-t2').textContent=t2===null?'not within 400 steps':String(t2);
 $('fl-final').textContent=last.map(v=>v.toFixed(3)).join(' and ');
 const F=frame(svg,{height:300,x0:0,x1:STEPS,y0:0,y1:3.5,yticks:ticks(0,3.5,7),xlabel:'step',ylabel:'singular values'});
 for(const level of [3,1])F.g.append(el('line',{x1:F.px(0),x2:F.px(STEPS),y1:F.py(level),y2:F.py(level),style:'stroke:var(--muted);stroke-width:1.2','stroke-dasharray':'6 4'}));
 for(const [k,colour] of [[0,'var(--mint)'],[1,'var(--warm)']])
  F.g.append(el('path',{d:values.map((v,t)=>`${t?'L':'M'}${F.px(t).toFixed(1)},${F.py(Math.min(3.5,v[k])).toFixed(1)}`).join(''),style:`fill:none;stroke:${colour};stroke-width:2.5`}));
}
for(const input of [alpha,eta])input.addEventListener('input',draw);
$('fl-new').addEventListener('click',()=>{seed+=1;draw();});
$('fl-reset').addEventListener('click',()=>{alpha.value=DEFAULTS.alpha;eta.value=DEFAULTS.eta;seed=DEFAULTS.seed;draw();});
onWidthChange(svg,draw);
draw();
