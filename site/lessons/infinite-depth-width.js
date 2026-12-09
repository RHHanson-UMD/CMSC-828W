// Controller for the depth-and-width histograms. Sampling and the prediction live in infinite-depth-width-model.mjs.
import {compare,histogram} from './infinite-depth-width-model.mjs';
import {el,frame,ticks,onWidthChange,show} from './plot.js';

const $=id=>document.getElementById(id),svg=$('dw-plot'),depth=$('dw-depth'),width=$('dw-width');
const DEFAULTS={depth:30,width:60,seed:1},SAMPLES=200,BINS=28;let seed=DEFAULTS.seed,result=null;
const fmt=v=>(+v.toFixed(3)).toString();

function compute(){show(depth);show(width);result=compare({depth:+depth.value,width:+width.value,samples:SAMPLES,seed});}
function draw(){
 const {a,b,summaryA,summaryB,prediction}=result,d=+depth.value,n=+width.value;
 $('dw-ratio').textContent=fmt(d/n);$('dw-var-a').textContent=fmt(summaryA.variance);$('dw-var-b').textContent=fmt(summaryB.variance);$('dw-var-p').textContent=fmt(prediction.variance);
 const all=[...a,...b].filter(Number.isFinite).sort((p,q)=>p-q),q=f=>all[Math.min(all.length-1,Math.floor(f*all.length))];
 const sd=Math.sqrt(prediction.variance),lo=Math.min(q(0.005),prediction.mean-3.5*sd),hi=Math.max(q(0.995),prediction.mean+3.5*sd),w=(hi-lo)/BINS;
 const ha=histogram(a,lo,hi,BINS).map(c=>c/(summaryA.count*w)),hb=histogram(b,lo,hi,BINS).map(c=>c/(summaryB.count*w));
 const pdf=x=>Math.exp(-((x-prediction.mean)**2)/(2*prediction.variance))/Math.sqrt(2*Math.PI*prediction.variance);
 const top=Math.max(...ha,...hb,pdf(prediction.mean))*1.1;
 const F=frame(svg,{height:300,x0:lo,x1:hi,y0:0,y1:top,yticks:ticks(0,top,4),xlabel:'log(‖h_d‖ / ‖h_0‖)',ylabel:'density'});
 ha.forEach((h,i)=>F.g.append(el('rect',{x:F.px(lo+i*w)+0.5,y:F.py(h),width:Math.max(0,F.px(lo+(i+1)*w)-F.px(lo+i*w)-1),height:F.py(0)-F.py(h),style:'fill:var(--mint);opacity:.5'})));
 const step=hb.map((h,i)=>`${i?'L':'M'}${F.px(lo+i*w).toFixed(1)},${F.py(h).toFixed(1)}L${F.px(lo+(i+1)*w).toFixed(1)},${F.py(h).toFixed(1)}`).join('');
 F.g.append(el('path',{d:step,style:'fill:none;stroke:var(--warm);stroke-width:2'}));
 const pts=Array.from({length:121},(_,i)=>lo+(hi-lo)*i/120);
 F.g.append(el('path',{d:pts.map((x,i)=>`${i?'L':'M'}${F.px(x).toFixed(1)},${F.py(pdf(x)).toFixed(1)}`).join(''),style:'fill:none;stroke:var(--violet);stroke-width:2','stroke-dasharray':'6 4'}));
}
for(const input of [depth,width])input.addEventListener('change',()=>{compute();draw();});
for(const input of [depth,width])input.addEventListener('input',()=>{show(depth);show(width);});
$('dw-new').addEventListener('click',()=>{seed+=1;compute();draw();});
$('dw-reset').addEventListener('click',()=>{depth.value=DEFAULTS.depth;width.value=DEFAULTS.width;seed=DEFAULTS.seed;compute();draw();});
onWidthChange(svg,draw);
compute();draw();
