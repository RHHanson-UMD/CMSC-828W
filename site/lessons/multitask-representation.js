// Controller for the target-sample-cost figure. The simulation (source tasks, learned subspace, target fits) lives in
// multitask-representation-model.mjs.
import {simulate,DEFAULTS as SIM} from './multitask-representation-model.mjs';
import {el,frame,path,powerTicks,ticks,onWidthChange,show} from './plot.js';

const $=id=>document.getElementById(id),svg=$('mt-plot'),k=$('mt-k'),T=$('mt-T');
const DEFAULTS={k:4,T:15,seed:1},LO=-2,HI=2,N2=20;
let seed=DEFAULTS.seed;
const fmt=v=>!Number.isFinite(v)?'—':v>=1000?String(Math.round(v)):v.toPrecision(3);

function draw(){
 show(k);show(T);
 const r=simulate({k:+k.value,T:+T.value,seed}),i=r.ns.indexOf(N2);
 $('mt-raw').textContent=fmt(r.raw[i]);$('mt-learned').textContent=fmt(r.learned[i]);$('mt-oracle').textContent=fmt(r.oracle[i]);
 $('mt-sub').textContent=r.subspace.toFixed(3);$('mt-weights').textContent=`${r.d} raw, ${r.k} with the representation`;
 $('mt-seed').textContent=String(seed);
 const F=frame(svg,{height:320,x0:0,x1:Math.max(...r.ns),y0:LO,y1:HI,yticks:powerTicks(LO,HI),xlabel:'target samples n₂',ylabel:'excess risk (log scale)'});
 const pts=ys=>r.ns.map((n,j)=>[n,Math.max(LO-1,Math.min(HI+1,Math.log10(ys[j])))]);
 F.g.append(el('line',{x1:F.px(r.d),x2:F.px(r.d),y1:F.py(LO),y2:F.py(HI),style:'stroke:var(--muted);stroke-width:1','stroke-dasharray':'3 4'}));
 F.g.append(el('line',{x1:F.px(r.k),x2:F.px(r.k),y1:F.py(LO),y2:F.py(HI),style:'stroke:var(--muted);stroke-width:1','stroke-dasharray':'3 4'}));
 for(const [key,style] of [['raw','stroke:var(--warm)'],['oracle','stroke:var(--violet);stroke-dasharray:6 4'],['learned','stroke:var(--mint)']])
  F.g.append(el('path',{d:path(F,pts(r[key])),style:`fill:none;${style};stroke-width:2;stroke-linejoin:round`}));
}
for(const input of [k,T])input.addEventListener('input',draw);
$('mt-new').addEventListener('click',()=>{seed+=1;draw();});
$('mt-reset').addEventListener('click',()=>{k.value=DEFAULTS.k;T.value=DEFAULTS.T;seed=DEFAULTS.seed;draw();});
onWidthChange(svg,draw);
draw();
