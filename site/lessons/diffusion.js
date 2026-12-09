// Controller for the noising figure. The schedule, the seeded data, the noised samples, the exact marginal and the
// histogram come from diffusion-model.mjs.
import {schedule,signalScale,noiseStd,snr,sample,noised,marginal,histogram} from './diffusion-model.mjs';
import {el,frame,ticks,path,onWidthChange,show} from './plot.js';

const $=id=>document.getElementById(id),svg=$('dif-plot'),step=$('dif-t');
const DEFAULTS={t:100,seed:1},LO=-4.5,HI=4.5,BINS=60,{alphaBar}=schedule();
let seed=DEFAULTS.seed,data=sample(seed);
const fmt=(v,d=4)=>v<1e-3&&v>0?v.toExponential(2):v.toFixed(d);

function draw(){
 show(step);
 const t=+step.value,ab=alphaBar[t];
 $('dif-ab').textContent=fmt(ab);$('dif-signal').textContent=fmt(signalScale(ab));$('dif-noise').textContent=fmt(noiseStd(ab));
 $('dif-snr').textContent=t===0?'∞':fmt(snr(ab),3);$('dif-seed').textContent=String(seed);
 const h=histogram(noised(data,ab),LO,HI,BINS),xs=[];for(let i=0;i<=300;i++)xs.push(LO+(HI-LO)*i/300);
 const top=Math.max(...h.map(b=>b.density),...xs.map(x=>marginal(x,ab))),y1=Math.max(0.5,Math.ceil(top*10)/10);
 const F=frame(svg,{height:300,x0:LO,x1:HI,y0:0,y1,xticks:ticks(-4,4,8),yticks:ticks(0,y1,4),xlabel:'noised value',ylabel:'density'});
 for(const b of h)if(b.count)F.g.append(el('rect',{x:F.px(b.lo)+0.5,y:F.py(b.density),width:Math.max(0.5,F.px(b.hi)-F.px(b.lo)-1),height:F.py(0)-F.py(b.density),style:'fill:var(--muted);opacity:.55'}));
 F.g.append(el('path',{d:path(F,xs.map(x=>[x,Math.exp(-x*x/2)/Math.sqrt(2*Math.PI)])),style:'fill:none;stroke:var(--warm);stroke-width:1.8;stroke-dasharray:6 4'}));
 F.g.append(el('path',{d:path(F,xs.map(x=>[x,marginal(x,ab)])),style:'fill:none;stroke:var(--mint);stroke-width:2.4'}));
}
step.addEventListener('input',draw);
$('dif-new').addEventListener('click',()=>{seed+=1;data=sample(seed);draw();});
$('dif-reset').addEventListener('click',()=>{step.value=DEFAULTS.t;seed=DEFAULTS.seed;data=sample(seed);draw();});
onWidthChange(svg,draw);
draw();
