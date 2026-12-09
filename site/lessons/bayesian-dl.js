// Controller for the Bayesian linear regression figure. The basis, the exact log marginal likelihood and the posterior
// live in bayesian-dl-model.mjs.
import {model,truth,DEFAULTS as M} from './bayesian-dl-model.mjs';
import {el,frame,ticks,path,onWidthChange,show,minus} from './plot.js';

const $=id=>document.getElementById(id),fitSvg=$('bdl-fit'),evSvg=$('bdl-ev'),K=$('bdl-K'),s=$('bdl-s');
const DEFAULTS={K:M.K,s:M.s,seed:1},Y=2.5;
let seed=DEFAULTS.seed;
const num=(v,d=2)=>minus(v.toFixed(d));

function draw(){
 show(K);show(s,v=>(+v).toFixed(1));
 const r=model({K:+K.value,s:+s.value,seed});
 $('bdl-total').textContent=num(r.evidence.total);$('bdl-fitterm').textContent=num(r.evidence.fit);
 $('bdl-complexity').textContent=num(r.evidence.complexity);$('bdl-best').textContent=String(r.best);
 $('bdl-gamma').textContent=`${r.gamma.toFixed(2)} of ${r.K}`;$('bdl-seed').textContent=String(seed);
 // Upper plot: data, the true function, the predictive mean and a band of ±2 predictive standard deviations.
 const F=frame(fitSvg,{height:280,x0:-1,x1:1,y0:-Y,y1:Y,yticks:ticks(-Y,Y,4),xlabel:'input x',ylabel:'target y'});
 const clamp=v=>Math.max(-Y-1,Math.min(Y+1,v));
 const up=r.band.map(b=>[b.x,clamp(b.mean+2*b.sd)]),down=r.band.map(b=>[b.x,clamp(b.mean-2*b.sd)]).reverse();
 F.g.append(el('path',{d:path(F,[...up,...down])+'Z',style:'fill:var(--violet);opacity:0.18;stroke:none'}));
 F.g.append(el('path',{d:path(F,r.band.map(b=>[b.x,truth(b.x)])),style:'fill:none;stroke:var(--muted);stroke-width:1.5','stroke-dasharray':'5 4'}));
 F.g.append(el('path',{d:path(F,r.band.map(b=>[b.x,clamp(b.mean)])),style:'fill:none;stroke:var(--violet);stroke-width:2'}));
 r.xs.forEach((x,i)=>F.g.append(el('circle',{cx:F.px(x),cy:F.py(r.ys[i]),r:3.5,style:'fill:var(--warm)'})));
 // Lower plot: the log marginal likelihood against the number of basis functions.
 const top=Math.ceil(Math.max(...r.curve)/5)*5+5,bottom=top-35,low=bottom-1;
 const E=frame(evSvg,{height:260,x0:0.5,x1:r.curve.length+0.5,y0:bottom,y1:top,xticks:ticks(1,r.curve.length,6).filter(([v])=>Number.isInteger(v)),yticks:ticks(bottom,top,5),
  xlabel:'basis functions K',ylabel:'log p(y)'});
 const pts=r.curve.map((v,i)=>[i+1,Math.max(low,v)]);
 E.g.append(el('path',{d:path(E,pts),style:'fill:none;stroke:var(--mint);stroke-width:2'}));
 pts.forEach(([k,v])=>E.g.append(el('circle',{cx:E.px(k),cy:E.py(v),r:k===r.K?6.5:3.5,style:k===r.K?'fill:var(--warm)':'fill:var(--mint)'})));
 E.g.append(el('line',{x1:E.px(r.best),x2:E.px(r.best),y1:E.py(bottom),y2:E.py(top),style:'stroke:var(--muted);stroke-width:1','stroke-dasharray':'3 4'}));
}
for(const input of [K,s])input.addEventListener('input',draw);
$('bdl-new').addEventListener('click',()=>{seed+=1;draw();});
$('bdl-reset').addEventListener('click',()=>{K.value=DEFAULTS.K;s.value=DEFAULTS.s;seed=DEFAULTS.seed;draw();});
onWidthChange(fitSvg,draw);
draw();
