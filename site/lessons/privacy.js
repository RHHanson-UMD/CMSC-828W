// Controller for the DP-SGD figure. The per-example gradients, clipping, noise and the single-release ε come from
// privacy-model.mjs.
import {figure,DEFAULTS as M} from './privacy-model.mjs';
import {el,frame,ticks,onWidthChange,show,minus} from './plot.js';

const $=id=>document.getElementById(id),svg=$('pv-plot'),CIn=$('pv-C'),sigmaIn=$('pv-sigma');
const DEFAULTS={C:M.C,sigma:M.sigma,noiseSeed:M.noiseSeed},LIM=3.2,HEIGHT=360;
let noiseSeed=DEFAULTS.noiseSeed;
const pt=v=>`(${minus(v[0].toFixed(3))}, ${minus(v[1].toFixed(3))})`;

function arrow(F,[dx,dy],style,head=6){
 const x1=F.px(0),y1=F.py(0),x2=F.px(dx),y2=F.py(dy),L=Math.hypot(x2-x1,y2-y1);
 if(L<1)return el('g');
 const ux=(x2-x1)/L,uy=(y2-y1)/L,h=Math.min(head,L*0.6);
 return el('path',{d:`M${x1},${y1}L${x2},${y2}M${x2-h*ux+h*0.6*uy},${y2-h*uy-h*0.6*ux}L${x2},${y2}L${x2-h*ux-h*0.6*uy},${y2-h*uy+h*0.6*ux}`,style:`fill:none;stroke-linecap:round;stroke-linejoin:round;${style}`});
}
function draw(){
 show(CIn,v=>(+v).toFixed(1));show(sigmaIn,v=>(+v).toFixed(1));
 const r=figure({C:+CIn.value,sigma:+sigmaIn.value,noiseSeed});
 const probe=frame(svg,{height:HEIGHT,x0:-LIM,x1:LIM,y0:-LIM,y1:LIM,xlabel:'g₁',ylabel:'g₂'});
 const pw=probe.W-probe.l-probe.r,ph=probe.H-probe.t-probe.b,X=LIM*Math.max(1,pw/ph),Y=LIM*Math.max(1,ph/pw);
 const F=frame(svg,{height:HEIGHT,x0:-X,x1:X,y0:-Y,y1:Y,yticks:ticks(-Y,Y,4),xlabel:'g₁',ylabel:'g₂'});
 const unit=F.px(1)-F.px(0);
 F.g.append(el('circle',{cx:F.px(0),cy:F.py(0),r:r.C*unit,style:'fill:var(--violet);fill-opacity:.08;stroke:var(--violet);stroke-width:1.5','stroke-dasharray':'5 4'}));
 for(const g of r.grads)F.g.append(arrow(F,g,'stroke:var(--muted);stroke-width:1.2;opacity:.8',5));
 for(const g of r.clipped)F.g.append(arrow(F,g,'stroke:var(--violet);stroke-width:2',5));
 // One standard deviation of the noise on the average, around the clipped mean.
 F.g.append(el('circle',{cx:F.px(r.clippedMean[0]),cy:F.py(r.clippedMean[1]),r:r.noiseStd*unit,style:'fill:none;stroke:var(--warm);stroke-width:1.2','stroke-dasharray':'3 3'}));
 F.g.append(arrow(F,r.trueMean,'stroke:var(--ink);stroke-width:2.5',8));
 F.g.append(arrow(F,r.clippedMean,'stroke:var(--mint);stroke-width:3',8));
 F.g.append(arrow(F,r.noisy,'stroke:var(--warm);stroke-width:3',8));
 $('pv-count').textContent=`${r.count} of ${r.grads.length}`;
 $('pv-true').textContent=pt(r.trueMean);$('pv-clipped').textContent=pt(r.clippedMean);$('pv-noisy').textContent=pt(r.noisy);
 $('pv-std').textContent=r.noiseStd.toFixed(4);
 $('pv-eps').textContent=r.epsilon.toFixed(2);
}
CIn.addEventListener('input',draw);sigmaIn.addEventListener('input',draw);
$('pv-noise').addEventListener('click',()=>{noiseSeed+=1;draw();});
$('pv-reset').addEventListener('click',()=>{CIn.value=DEFAULTS.C;sigmaIn.value=DEFAULTS.sigma;noiseSeed=DEFAULTS.noiseSeed;draw();});
onWidthChange(svg,draw);
draw();
