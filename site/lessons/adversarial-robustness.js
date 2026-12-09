// Controller for the ℓ∞ attack figure. Data, the linear classifier and the attack live in adversarial-robustness-model.mjs.
import {points,attack,W,B} from './adversarial-robustness-model.mjs';
import {el,frame,ticks,onWidthChange,show} from './plot.js';

const $=id=>document.getElementById(id),svg=$('adv-plot'),eps=$('adv-eps');
const DEFAULTS={eps:0.25,seed:1},LIM=3.5;let seed=DEFAULTS.seed,data=points(seed);
const pct=v=>`${Math.round(100*v)}%`;

function draw(){
 show(eps);
 const e=+eps.value,r=attack(data,e);
 $('adv-budget').textContent=(+r.budget.toFixed(3)).toString();
 $('adv-clean').textContent=pct(r.clean);$('adv-robust').textContent=pct(r.robust);
 $('adv-flipped').textContent=String(r.flipped);$('adv-seed').textContent=String(seed);
 const F=frame(svg,{height:340,x0:-LIM,x1:LIM,y0:-LIM,y1:LIM,xticks:ticks(-3,3,6),yticks:ticks(-3,3,6),xlabel:'x₁',ylabel:'x₂'});
 // The boundary w·x + b = 0 and the band |w·x + b| ≤ ε‖w‖₁ inside which a correct point can be flipped.
 const line=(c,style)=>F.g.append(el('line',{x1:F.px(-LIM),y1:F.py((c-B-W[0]*-LIM)/W[1]),x2:F.px(LIM),y2:F.py((c-B-W[0]*LIM)/W[1]),style}));
 line(0,'stroke:var(--ink);stroke-width:1.8');
 if(r.budget>0)for(const c of [r.budget,-r.budget])line(c,'stroke:var(--muted);stroke-width:1.2;stroke-dasharray:5 4');
 for(const p of r.rows){
  const [x,y]=p.x,colour=p.y>0?'var(--mint)':'var(--warm)';
  F.g.append(el('rect',{x:F.px(x-e),y:F.py(y+e),width:F.px(x+e)-F.px(x-e),height:F.py(y-e)-F.py(y+e),style:`fill:none;stroke:${colour};stroke-width:1;opacity:.6`}));
  if(p.flipped){
   F.g.append(el('line',{x1:F.px(x),y1:F.py(y),x2:F.px(p.adv[0]),y2:F.py(p.adv[1]),style:'stroke:var(--violet);stroke-width:2'}));
   F.g.append(el('circle',{cx:F.px(p.adv[0]),cy:F.py(p.adv[1]),r:3,style:'fill:var(--violet)'}));
   F.g.append(el('circle',{cx:F.px(x),cy:F.py(y),r:9,style:'fill:none;stroke:var(--violet);stroke-width:2'}));
  }
  F.g.append(p.y>0?el('circle',{cx:F.px(x),cy:F.py(y),r:4.5,style:`fill:${colour}`})
   :el('rect',{x:F.px(x)-4,y:F.py(y)-4,width:8,height:8,style:`fill:${colour}`}));
 }
}
eps.addEventListener('input',draw);
$('adv-new').addEventListener('click',()=>{seed+=1;data=points(seed);draw();});
$('adv-reset').addEventListener('click',()=>{eps.value=DEFAULTS.eps;seed=DEFAULTS.seed;data=points(seed);draw();});
onWidthChange(svg,draw);
draw();
