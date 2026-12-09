// Controller for the randomized-smoothing figure. Φ, Φ⁻¹, the radius and the Monte Carlo bound live in
// certified-defenses-model.mjs.
import {figure,normInv,normPdf} from './certified-defenses-model.mjs';
import {el,frame,path,ticks,onWidthChange,show,minus} from './plot.js';

const $=id=>document.getElementById(id),svg=$('cert-plot'),sigma=$('cert-sigma'),pA=$('cert-pa');
const DEFAULTS={sigma:0.5,pA:0.84,seed:1},LO=-3,HI=3;let seed=DEFAULTS.seed;
const fmt=(v,d=3)=>v===null?'abstain':minus(+v.toFixed(d));

function draw(){
 show(sigma);show(pA);
 const s=+sigma.value,p=+pA.value,r=figure(s,p,{lo:LO,hi:HI,seed});
 $('cert-inv').textContent=fmt(normInv(p),4);$('cert-r').textContent=fmt(r.R);
 $('cert-mc').textContent=`${r.hits} of ${r.n} (${r.pHat.toFixed(3)})`;$('cert-low').textContent=fmt(r.pLow);
 $('cert-rmc').textContent=fmt(r.Rmc);$('cert-seed').textContent=String(seed);
 const F=frame(svg,{height:300,x0:LO,x1:HI,y0:0,y1:1,yticks:ticks(0,1,4),xticks:ticks(LO,HI,6),xlabel:'input x',ylabel:'probability of class A'});
 const t=Math.min(HI,r.t);
 // The base classifier: class A for x ≤ t, class B beyond.
 F.g.append(el('rect',{x:F.px(LO),y:F.py(1),width:F.px(t)-F.px(LO),height:F.py(0)-F.py(1),style:'fill:var(--mint);opacity:.08'}));
 F.g.append(el('rect',{x:F.px(t),y:F.py(1),width:Math.max(0,F.px(HI)-F.px(t)),height:F.py(0)-F.py(1),style:'fill:var(--warm);opacity:.08'}));
 F.g.append(el('line',{x1:F.px(t),x2:F.px(t),y1:F.py(0),y2:F.py(1),style:'stroke:var(--ink);stroke-width:1.5'}));
 // The noise density at x₀ = 0, rescaled to peak at 0.9, with the mass on class A filled.
 const dens=x=>0.9*normPdf(x/s)/normPdf(0),xs=Array.from({length:241},(_,i)=>LO+(HI-LO)*i/240);
 const under=xs.filter(x=>x<=t);
 if(under.length)F.g.append(el('path',{d:path(F,[[LO,0],...under.map(x=>[x,dens(x)]),[under.at(-1),0]])+'Z',style:'fill:var(--mint);opacity:.22'}));
 F.g.append(el('path',{d:path(F,xs.map(x=>[x,dens(x)])),style:'fill:none;stroke:var(--muted);stroke-width:1.2'}));
 // The smoothed probability of A and the level ½.
 F.g.append(el('line',{x1:F.px(LO),x2:F.px(HI),y1:F.py(0.5),y2:F.py(0.5),style:'stroke:var(--muted);stroke-width:1','stroke-dasharray':'5 4'}));
 F.g.append(el('path',{d:path(F,r.curve),style:'fill:none;stroke:var(--mint);stroke-width:2.2'}));
 // The certified interval around x₀ = 0, and the one certified from the Monte Carlo lower bound.
 const seg=(R,y,colour,w)=>{if(R===null)return;F.g.append(el('line',{x1:F.px(-R),x2:F.px(R),y1:F.py(y),y2:F.py(y),style:`stroke:${colour};stroke-width:${w};stroke-linecap:round`}));};
 seg(r.R,0.5,'var(--violet)',5);seg(r.Rmc,0.42,'var(--warm)',3);
 F.g.append(el('circle',{cx:F.px(0),cy:F.py(0.5),r:4,style:'fill:var(--ink)'}));
}
for(const input of [sigma,pA])input.addEventListener('input',draw);
$('cert-new').addEventListener('click',()=>{seed+=1;draw();});
$('cert-reset').addEventListener('click',()=>{sigma.value=DEFAULTS.sigma;pA.value=DEFAULTS.pA;seed=DEFAULTS.seed;draw();});
onWidthChange(svg,draw);
draw();
