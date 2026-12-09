// Controller for the group error-rate figure. The synthetic scores, the rates and the gaps come from fairness-model.mjs.
import {model,matchTpr,DEFAULTS as M} from './fairness-model.mjs';
import {el,frame,ticks,path,onWidthChange,show,minus} from './plot.js';

const $=id=>document.getElementById(id),svg=$('fa-plot'),tA=$('fa-tA'),tB=$('fa-tB');
const DEFAULTS={tA:M.tA,tB:M.tB};
const pct=v=>v.toFixed(3);

function draw(){
 show(tA,v=>minus((+v).toFixed(2)));show(tB,v=>minus((+v).toFixed(2)));
 const r=model({tA:+tA.value,tB:+tB.value});
 $('fa-tprA').textContent=pct(r.ra.tpr);$('fa-tprB').textContent=pct(r.rb.tpr);
 $('fa-fprA').textContent=pct(r.ra.fpr);$('fa-fprB').textContent=pct(r.rb.fpr);
 $('fa-selA').textContent=pct(r.ra.selection);$('fa-selB').textContent=pct(r.rb.selection);
 $('fa-dp').textContent=pct(r.gaps.parity);$('fa-eop').textContent=pct(r.gaps.opportunity);$('fa-eo').textContent=pct(r.gaps.odds);
 const F=frame(svg,{height:320,x0:0,x1:1,y0:0,y1:1,xticks:ticks(0,1,5),yticks:ticks(0,1,5),xlabel:'false positive rate',ylabel:'true positive rate'});
 F.g.append(el('line',{x1:F.px(0),y1:F.py(0),x2:F.px(1),y2:F.py(1),style:'stroke:var(--muted);stroke-width:1','stroke-dasharray':'3 4'}));
 for(const [curve,colour,style] of [[r.rocA,'var(--mint)',''],[r.rocB,'var(--violet)','stroke-dasharray:6 4;']])
  F.g.append(el('path',{d:path(F,curve),style:`fill:none;stroke:${colour};stroke-width:2;${style}`}));
 // Operating points: a disc for group A, a square for group B.
 F.g.append(el('circle',{cx:F.px(r.ra.fpr),cy:F.py(r.ra.tpr),r:6.5,style:'fill:var(--mint);stroke:var(--ink);stroke-width:1.5'}));
 F.g.append(el('rect',{x:F.px(r.rb.fpr)-6,y:F.py(r.rb.tpr)-6,width:12,height:12,style:'fill:var(--violet);stroke:var(--ink);stroke-width:1.5'}));
}
for(const input of [tA,tB])input.addEventListener('input',draw);
$('fa-match').addEventListener('click',()=>{const r=model({tA:+tA.value,tB:+tB.value});tB.value=matchTpr(r.B,r.ra.tpr,+tB.min,+tB.max,+tB.step);draw();});
$('fa-reset').addEventListener('click',()=>{tA.value=DEFAULTS.tA;tB.value=DEFAULTS.tB;draw();});
onWidthChange(svg,draw);
draw();
