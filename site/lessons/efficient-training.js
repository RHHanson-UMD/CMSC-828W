// Controller for the schedule figure. The schedule lives in efficient-training-model.mjs.
import {schedule,rate} from './efficient-training-model.mjs';
import {el,frame,path,ticks,onWidthChange,show} from './plot.js';

const $=id=>document.getElementById(id),svg=$('sched-plot'),warm=$('sched-warmup'),peak=$('sched-max');
const T=100,DEFAULTS={warmup:10,etaMax:0.1},fmt=v=>(+v.toFixed(4)).toString();

function draw(){
 show(warm);show(peak);
 const options={T,warmup:+warm.value,etaMax:+peak.value,etaMin:0},s=schedule(options),half=rate(T/2,options);
 $('sched-half').textContent=fmt(half);$('sched-peak').textContent=fmt(s.peak);$('sched-mean').textContent=fmt(s.mean);
 const y1=Math.max(0.1,Math.ceil(+peak.value*11)/10);
 const F=frame(svg,{height:280,x0:0,x1:T,y0:0,y1,yticks:ticks(0,y1,4),xlabel:'step t',ylabel:'step size η'});
 if(options.warmup>0)F.g.append(el('line',{x1:F.px(options.warmup),x2:F.px(options.warmup),y1:F.py(0),y2:F.py(y1),style:'stroke:var(--muted);stroke-width:1.2','stroke-dasharray':'5 4'}));
 F.g.append(el('path',{d:path(F,s.rates.map((r,t)=>[t,r])),style:'fill:none;stroke:var(--mint);stroke-width:2.5'}));
 F.g.append(el('circle',{cx:F.px(T/2),cy:F.py(half),r:5,style:'fill:var(--warm)'}));
}
for(const input of [warm,peak])input.addEventListener('input',draw);
$('sched-reset').addEventListener('click',()=>{warm.value=DEFAULTS.warmup;peak.value=DEFAULTS.etaMax;draw();});
onWidthChange(svg,draw);
draw();
