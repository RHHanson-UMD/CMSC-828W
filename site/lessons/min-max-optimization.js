// Controller for the GDA-versus-extragradient figure. The steps and factors come from min-max-optimization-model.mjs.
import {paths,START} from './min-max-optimization-model.mjs';
import {el,frame,ticks,path,onWidthChange,show,minus} from './plot.js';

const $=id=>document.getElementById(id),svg=$('mm-plot'),eta=$('mm-eta'),steps=$('mm-steps');
const DEFAULTS={eta:0.3,steps:30},Y=2.5,HEIGHT=340;
const num=v=>!Number.isFinite(v)||v>1e6?'more than a million':minus(v<1e-3?v.toExponential(1):v.toPrecision(3));

function draw(){
 show(eta);show(steps);
 const p=paths({eta:+eta.value,steps:+steps.value});
 $('mm-gda-factor').textContent=num(p.gdaFactor);$('mm-eg-factor').textContent=num(p.egFactor);
 $('mm-gda-dist').textContent=num(p.gdaDist);$('mm-eg-dist').textContent=num(p.egDist);
 // Equal scales on both axes, so circles about the equilibrium stay round: the x range follows the plot's shape.
 const opts={height:HEIGHT,y0:-Y,y1:Y,yticks:ticks(-Y,Y,4),xlabel:'x (descends)',ylabel:'y (ascends)'};
 const probe=frame(svg,{...opts,x0:-Y,x1:Y}),X=Y*(probe.W-probe.l-probe.r)/(probe.H-probe.t-probe.b);
 const F=frame(svg,{...opts,x0:-X,x1:X});
 const r0=Math.hypot(...START);
 F.g.append(el('circle',{cx:F.px(0),cy:F.py(0),r:F.px(r0)-F.px(0),style:'fill:none;stroke:var(--muted);stroke-width:1.2','stroke-dasharray':'6 4'}));
 const clip=q=>q.filter(([x,y])=>Number.isFinite(x)&&Number.isFinite(y)).map(([x,y])=>[Math.max(-50,Math.min(50,x)),Math.max(-50,Math.min(50,y))]);
 for(const [key,colour] of [['gda','var(--warm)'],['eg','var(--mint)']]){
  F.g.append(el('path',{d:path(F,clip(p[key])),style:`fill:none;stroke:${colour};stroke-width:2;stroke-linejoin:round`}));
  const [x,y]=clip([p[key].at(-1)])[0]??[0,0];
  F.g.append(el('circle',{cx:F.px(x),cy:F.py(y),r:3.5,style:`fill:${colour}`}));
 }
 F.g.append(el('circle',{cx:F.px(START[0]),cy:F.py(START[1]),r:4,style:'fill:var(--ink)'}));
 F.g.append(el('path',{d:`M${F.px(0)-5},${F.py(0)}h10M${F.px(0)},${F.py(0)-5}v10`,style:'stroke:var(--ink);stroke-width:1.6'}));
}
for(const input of [eta,steps])input.addEventListener('input',draw);
$('mm-reset').addEventListener('click',()=>{eta.value=DEFAULTS.eta;steps.value=DEFAULTS.steps;draw();});
onWidthChange(svg,draw);
draw();
