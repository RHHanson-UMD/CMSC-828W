// Controller for the reliability diagram. Seeded predictions, temperature scaling, the bins and the calibration
// errors live in uncertainty-reliability-model.mjs.
import {sample,predictions,bins,ece,accuracy,meanConfidence,nll,bestTemperature} from './uncertainty-reliability-model.mjs';
import {el,frame,ticks,onWidthChange,show} from './plot.js';

const $=id=>document.getElementById(id),svg=$('ur-plot'),counts=$('ur-counts'),temp=$('ur-t');
const DEFAULTS={T:1,seed:1},M=10;let seed=DEFAULTS.seed,data=sample(seed);
const fmt=(v,d=3)=>v.toFixed(d);

function draw(){
 show(temp,v=>String(+(+v).toFixed(1)));
 const preds=predictions(data,+temp.value),b=bins(preds,M,'width');
 $('ur-acc').textContent=fmt(accuracy(preds));$('ur-conf').textContent=fmt(meanConfidence(preds));
 $('ur-ece').textContent=fmt(ece(preds,M,'width'));$('ur-ecem').textContent=fmt(ece(preds,M,'mass'));
 $('ur-nll').textContent=fmt(nll(preds));$('ur-seed').textContent=String(seed);
 // Reliability diagram: accuracy bars, the gap to mean confidence, and the diagonal.
 const F=frame(svg,{height:300,x0:0,x1:1,y0:0,y1:1,xticks:ticks(0,1,5),yticks:ticks(0,1,5),xlabel:'confidence',ylabel:'accuracy'});
 F.g.append(el('line',{x1:F.px(0),y1:F.py(0),x2:F.px(1),y2:F.py(1),style:'stroke:var(--muted);stroke-width:1.2','stroke-dasharray':'5 4'}));
 for(const bin of b){
  if(!bin.count)continue;
  const x=F.px(bin.lo)+1,w=F.px(bin.hi)-F.px(bin.lo)-2;
  F.g.append(el('rect',{x,y:F.py(bin.acc),width:w,height:F.py(0)-F.py(bin.acc),style:'fill:var(--mint);opacity:.75'}));
  const top=Math.max(bin.acc,bin.conf),bottom=Math.min(bin.acc,bin.conf);
  F.g.append(el('rect',{x,y:F.py(top),width:w,height:F.py(bottom)-F.py(top),style:'fill:var(--warm);fill-opacity:.25;stroke:var(--warm);stroke-width:1.5'}));
  F.g.append(el('line',{x1:F.px(bin.conf),x2:F.px(bin.conf),y1:F.py(bin.conf)-5,y2:F.py(bin.conf)+5,style:'stroke:var(--ink);stroke-width:2'}));
 }
 // Bin counts.
 const top=Math.max(...b.map(x=>x.count)),hi=Math.max(100,Math.ceil(top/100)*100);
 const G=frame(counts,{height:180,x0:0,x1:1,y0:0,y1:hi,xticks:ticks(0,1,5),yticks:ticks(0,hi,3),xlabel:'confidence',ylabel:'predictions'});
 for(const bin of b)if(bin.count)G.g.append(el('rect',{x:G.px(bin.lo)+1,y:G.py(bin.count),width:G.px(bin.hi)-G.px(bin.lo)-2,height:G.py(0)-G.py(bin.count),style:'fill:var(--muted);opacity:.7'}));
}
temp.addEventListener('input',draw);
$('ur-fit').addEventListener('click',()=>{temp.value=bestTemperature(data);draw();});
$('ur-new').addEventListener('click',()=>{seed+=1;data=sample(seed);draw();});
$('ur-reset').addEventListener('click',()=>{temp.value=DEFAULTS.T;seed=DEFAULTS.seed;data=sample(seed);draw();});
onWidthChange(svg,draw);
draw();
