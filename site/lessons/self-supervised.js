// Controller for the contrastive-embedding figure. The loss, its gradient and the steps come from
// self-supervised-model.mjs; this file keeps the current angles and draws them.
import {init,step,figure} from './self-supervised-model.mjs';
import {el,frame,ticks,onWidthChange,show,minus} from './plot.js';

const $=id=>document.getElementById(id),svg=$('ssl-plot'),tau=$('ssl-tau'),eta=$('ssl-eta');
const DEFAULTS={tau:0.5,eta:0.2,seed:1},R=1.35,HEIGHT=340;
let seed=DEFAULTS.seed,phi=init(seed),steps=0;
const fmt=v=>minus(v.toFixed(3));
// The six items' colours: three theme colours, each used for two items, the second drawn hollow.
const COLOURS=['var(--mint)','var(--warm)','var(--violet)'];

function draw(){
 show(tau);show(eta);
 const r=figure(phi,+tau.value);
 $('ssl-loss').textContent=fmt(r.loss);$('ssl-pos').textContent=fmt(r.pos);$('ssl-neg').textContent=fmt(r.neg);
 $('ssl-steps').textContent=String(steps);
 const opts={height:HEIGHT,y0:-R,y1:R,yticks:ticks(-1,1,2),xlabel:'z₁',ylabel:'z₂'};
 const probe=frame(svg,{...opts,x0:-R,x1:R}),X=R*(probe.W-probe.l-probe.r)/(probe.H-probe.t-probe.b);
 const F=frame(svg,{...opts,x0:-X,x1:X,xticks:ticks(-1,1,2)});
 F.g.append(el('circle',{cx:F.px(0),cy:F.py(0),r:F.px(1)-F.px(0),style:'fill:none;stroke:var(--line);stroke-width:1.2'}));
 for(let m=0;m<r.points.length/2;m++){
  const [a,b]=[r.points[2*m],r.points[2*m+1]],colour=COLOURS[m%3],hollow=m>=3;
  F.g.append(el('line',{x1:F.px(a[0]),y1:F.py(a[1]),x2:F.px(b[0]),y2:F.py(b[1]),style:`stroke:${colour};stroke-width:1.6;opacity:.7`}));
  for(const p of [a,b])F.g.append(el('circle',{cx:F.px(p[0]),cy:F.py(p[1]),r:5,style:hollow?`fill:var(--surface);stroke:${colour};stroke-width:2`:`fill:${colour}`}));
 }
}
const advance=n=>{for(let i=0;i<n;i++)phi=step(phi,+tau.value,+eta.value);steps+=n;draw();};
for(const input of [tau,eta])input.addEventListener('input',draw);
$('ssl-step').addEventListener('click',()=>advance(1));
$('ssl-step10').addEventListener('click',()=>advance(10));
$('ssl-new').addEventListener('click',()=>{seed+=1;phi=init(seed);steps=0;draw();});
$('ssl-reset').addEventListener('click',()=>{tau.value=DEFAULTS.tau;eta.value=DEFAULTS.eta;seed=DEFAULTS.seed;phi=init(seed);steps=0;draw();});
onWidthChange(svg,draw);
draw();
