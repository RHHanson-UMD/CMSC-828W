// Controller for the double-descent figure. Data, features and fits live in generalization-interpolation-model.mjs.
import {curve} from './generalization-interpolation-model.mjs';
import {el,frame,ticks,powerTicks,onWidthChange,show} from './plot.js';

const $=id=>document.getElementById(id),svg=$('dd-plot'),noise=$('dd-noise');
const DEFAULTS={noise:0.5,seed:1};let seed=DEFAULTS.seed,result=null;
const sig=v=>v<1e-3?v.toExponential(1).replace('-','−'):(+v.toPrecision(3)).toString();

function compute(){show(noise);result=curve(seed,{noise:+noise.value});$('dd-seed').textContent=String(seed);}
function draw(){
 const {n,fits,peak,best}=result;
 $('dd-peak').textContent=`p = ${peak.p} (p/n = ${(+(peak.p/n).toFixed(2))})`;
 $('dd-peak-error').textContent=sig(peak.test);
 $('dd-best').textContent=`${sig(best.test)} at p = ${best.p}`;
 $('dd-train').textContent=sig(fits.find(f=>f.p===2*n).train);
 const logs=fits.map(f=>Math.log10(f.test)),lo=Math.floor(Math.min(...logs)),hi=Math.max(lo+1,Math.ceil(Math.max(...logs)));
 const F=frame(svg,{height:300,x0:0,x1:3,y0:lo,y1:hi,xticks:ticks(0,3,6),yticks:powerTicks(lo,hi),xlabel:'p / n',ylabel:'test error'});
 F.g.append(el('line',{x1:F.px(1),x2:F.px(1),y1:F.py(lo),y2:F.py(hi),style:'stroke:var(--muted);stroke-width:1.2','stroke-dasharray':'5 4'}));
 F.g.append(el('path',{d:fits.map((f,i)=>`${i?'L':'M'}${F.px(f.p/n).toFixed(1)},${F.py(Math.log10(f.test)).toFixed(1)}`).join(''),style:'fill:none;stroke:var(--mint);stroke-width:1.5;opacity:.6'}));
 for(const f of fits)F.g.append(el('circle',{cx:F.px(f.p/n),cy:F.py(Math.log10(f.test)),r:f===peak?6:3.5,style:f===peak?'fill:var(--warm)':'fill:var(--mint)'}));
}
noise.addEventListener('input',()=>{compute();draw();});
$('dd-new').addEventListener('click',()=>{seed+=1;compute();draw();});
$('dd-reset').addEventListener('click',()=>{noise.value=DEFAULTS.noise;seed=DEFAULTS.seed;compute();draw();});
onWidthChange(svg,draw);
compute();draw();
