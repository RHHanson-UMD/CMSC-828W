// Controller for the width experiment. The network, its gradient and the training live in neural-tangent-kernel-model.mjs.
import {sweep,WIDTHS} from './neural-tangent-kernel-model.mjs';
import {el,frame,powerTicks,onWidthChange,show,minus} from './plot.js';

const $=id=>document.getElementById(id),svg=$('ntk-plot'),steps=$('ntk-steps');
const DEFAULTS={steps:150,seed:1};let seed=DEFAULTS.seed,result=null;
const sig=v=>minus((+v.toPrecision(3)).toString());

function compute(){show(steps);result=sweep({seed,steps:+steps.value});}
function draw(){
 const {runs,slope}=result,first=runs[0],last=runs.at(-1);
 $('ntk-slope').textContent=minus(slope.toFixed(2));$('ntk-small').textContent=sig(first.relativeChange);
 $('ntk-large').textContent=sig(last.relativeChange);$('ntk-loss').textContent=last.lossEnd<1e-3?minus(last.lossEnd.toExponential(1)):sig(last.lossEnd);
 const xs=runs.map(r=>Math.log10(r.m)),ys=runs.map(r=>Math.log10(r.relativeChange));
 const lo=Math.floor(Math.min(...ys)),hi=Math.max(lo+1,Math.ceil(Math.max(...ys)));
 const F=frame(svg,{height:300,x0:1,x1:3.8,y0:lo,y1:hi,xticks:WIDTHS.filter((_,i)=>i%2===0).map(m=>[Math.log10(m),String(m)]),yticks:powerTicks(lo,hi),xlabel:'width m (log scale)',ylabel:'relative change'});
 const mx=xs.reduce((a,b)=>a+b,0)/xs.length,my=ys.reduce((a,b)=>a+b,0)/ys.length;
 F.g.append(el('line',{x1:F.px(1),y1:F.py(my-0.5*(1-mx)),x2:F.px(3.8),y2:F.py(my-0.5*(3.8-mx)),style:'stroke:var(--warm);stroke-width:2','stroke-dasharray':'7 5'}));
 xs.forEach((x,i)=>F.g.append(el('circle',{cx:F.px(x),cy:F.py(ys[i]),r:5,style:'fill:var(--mint)'})));
}
steps.addEventListener('input',()=>{compute();draw();});
$('ntk-new').addEventListener('click',()=>{seed+=1;compute();draw();});
$('ntk-reset').addEventListener('click',()=>{steps.value=DEFAULTS.steps;seed=DEFAULTS.seed;compute();draw();});
onWidthChange(svg,draw);
compute();draw();
