// Controller for the optimizer-trajectory figure. The methods live in dl-optimization-model.mjs.
import {trajectories,f,CURVATURES} from './dl-optimization-model.mjs';
import {el,frame,path,onWidthChange,show,minus} from './plot.js';

const $=id=>document.getElementById(id),svg=$('opt-plot'),eta=$('opt-eta'),beta=$('opt-beta');
const DEFAULTS={eta:0.05,beta:0.9},STEPS=60,LEVELS=[0.125,0.5,1.125,2,3.125,4.5];
const num=v=>!Number.isFinite(v)||Math.abs(v)>1e6?'diverged':minus(v<1e-4?v.toExponential(1):v.toPrecision(3));

function draw(){
 show(eta);show(beta);
 const e=+eta.value,b=+beta.value,t=trajectories({eta:e,beta:b,steps:STEPS}),factor=+(1-CURVATURES[1]*e).toFixed(9);
 $('opt-factor').textContent=minus(+factor.toFixed(3));
 $('opt-stable').textContent=Math.abs(factor)<1?'shrinks':Math.abs(factor)===1?'bounces without shrinking':'diverges';
 $('opt-f-gd').textContent=num(f(t.gd.at(-1)));$('opt-f-mom').textContent=num(f(t.momentum.at(-1)));$('opt-f-adam').textContent=num(f(t.adam.at(-1)));
 const F=frame(svg,{height:320,x0:-3,x1:3,y0:-1.6,y1:1.6,xlabel:'x',ylabel:'y'});
 for(const c of LEVELS)F.g.append(el('ellipse',{cx:F.px(0),cy:F.py(0),rx:F.px(Math.sqrt(2*c))-F.px(0),ry:F.py(0)-F.py(Math.sqrt(2*c/CURVATURES[1])),style:'fill:none;stroke:var(--line);stroke-width:1.2'}));
 const clip=p=>p.filter(([x,y])=>Number.isFinite(x)&&Number.isFinite(y)).map(([x,y])=>[Math.max(-50,Math.min(50,x)),Math.max(-50,Math.min(50,y))]);
 for(const [key,colour,dash] of [['gd','var(--warm)',''],['momentum','var(--mint)',''],['adam','var(--violet)','6 4']]){
  F.g.append(el('path',{d:path(F,clip(t[key])),style:`fill:none;stroke:${colour};stroke-width:2;stroke-linejoin:round`,'stroke-dasharray':dash||null}));
 }
 F.g.append(el('circle',{cx:F.px(t.gd[0][0]),cy:F.py(t.gd[0][1]),r:4,style:'fill:var(--ink)'}));
 F.g.append(el('circle',{cx:F.px(0),cy:F.py(0),r:3,style:'fill:none;stroke:var(--ink)'}));
}
for(const input of [eta,beta])input.addEventListener('input',draw);
$('opt-reset').addEventListener('click',()=>{eta.value=DEFAULTS.eta;beta.value=DEFAULTS.beta;draw();});
onWidthChange(svg,draw);
draw();
