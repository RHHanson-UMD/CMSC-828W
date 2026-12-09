// Controller for the domain-shift figure. Samples, the source classifier and the joint-error search live in
// domain-adaptation-model.mjs.
import {figure} from './domain-adaptation-model.mjs';
import {el,frame,ticks,onWidthChange,show} from './plot.js';

const $=id=>document.getElementById(id),svg=$('da-plot'),angle=$('da-angle');
const DEFAULTS={angle:30,seed:1},LIM=3;let seed=DEFAULTS.seed;
const fmt=v=>v.toFixed(3);

/** The line w·x + b = 0 as a segment long enough to cross the plot; the frame's clip trims it. */
function boundary(F,h,style){
 const n2=h.w[0]**2+h.w[1]**2,p=[-h.b*h.w[0]/n2,-h.b*h.w[1]/n2],d=[-h.w[1]/Math.sqrt(n2),h.w[0]/Math.sqrt(n2)],L=4*LIM;
 F.g.append(el('line',{x1:F.px(p[0]-L*d[0]),y1:F.py(p[1]-L*d[1]),x2:F.px(p[0]+L*d[0]),y2:F.py(p[1]+L*d[1]),style}));
}
function mark(F,p,filled){
 const colour=p.y?'var(--mint)':'var(--warm)',x=F.px(p.x[0]),y=F.py(p.x[1]);
 const style=filled?`fill:${colour};opacity:.8`:`fill:none;stroke:${colour};stroke-width:1.5`;
 F.g.append(p.y?el('circle',{cx:x,cy:y,r:3.6,style}):el('rect',{x:x-3.4,y:y-3.4,width:6.8,height:6.8,style}));
}
function draw(){
 show(angle);
 const r=figure(+angle.value,seed);
 $('da-es').textContent=fmt(r.epsS);$('da-et').textContent=fmt(r.epsT);$('da-lambda').textContent=fmt(r.lambda);
 $('da-gap').textContent=fmt(Math.max(0,r.gap));$('da-seed').textContent=String(seed);
 const F=frame(svg,{height:340,x0:-LIM,x1:LIM,y0:-LIM,y1:LIM,xticks:ticks(-3,3,6),yticks:ticks(-3,3,6),xlabel:'x₁',ylabel:'x₂'});
 for(const p of r.S)mark(F,p,true);
 for(const p of r.T)mark(F,p,false);
 boundary(F,r.h,'stroke:var(--ink);stroke-width:2');
 boundary(F,r.hStar,'stroke:var(--violet);stroke-width:2;stroke-dasharray:6 4');
}
angle.addEventListener('input',draw);
$('da-new').addEventListener('click',()=>{seed+=1;draw();});
$('da-reset').addEventListener('click',()=>{angle.value=DEFAULTS.angle;seed=DEFAULTS.seed;draw();});
onWidthChange(svg,draw);
draw();
