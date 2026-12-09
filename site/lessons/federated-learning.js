// Controller for the client-drift figure. The clients, the FedAvg rounds, the optimum and the fixed point come from
// federated-learning-model.mjs.
import {figure,CLIENTS,DEFAULTS as M} from './federated-learning-model.mjs';
import {el,frame,ticks,onWidthChange,show,minus} from './plot.js';

const $=id=>document.getElementById(id),svg=$('fl-plot'),EIn=$('fl-E'),shareIn=$('fl-share');
const DEFAULTS={E:M.E,share:M.share},LIM=3,HEIGHT=360,COLOURS=['var(--violet)','var(--warm)'];
const pt=v=>`(${minus(v[0].toFixed(3))}, ${minus(v[1].toFixed(3))})`;

function draw(){
 show(EIn);show(shareIn,v=>(+v).toFixed(2));
 const r=figure({E:+EIn.value,share:+shareIn.value});
 const probe=frame(svg,{height:HEIGHT,x0:-LIM,x1:LIM,y0:-LIM,y1:LIM,xlabel:'θ₁',ylabel:'θ₂'});
 const pw=probe.W-probe.l-probe.r,ph=probe.H-probe.t-probe.b,X=LIM*Math.max(1,pw/ph),Y=LIM*Math.max(1,ph/pw);
 const F=frame(svg,{height:HEIGHT,x0:-X,x1:X,y0:-Y,y1:Y,yticks:ticks(-Y,Y,4),xlabel:'θ₁',ylabel:'θ₂'});
 const line=(pts,style)=>el('path',{d:pts.map(([x,y],i)=>`${i?'L':'M'}${F.px(x).toFixed(1)},${F.py(y).toFixed(1)}`).join(''),style:`fill:none;${style}`});
 // Level sets F_k = level of each client's loss (ellipses, since A_k is diagonal), and its optimum.
 CLIENTS.forEach((cl,k)=>{
  for(const level of [0.3,1.2,2.7]){
   const rx=Math.sqrt(2*level/cl.A[0][0]),ry=Math.sqrt(2*level/cl.A[1][1]);
   F.g.append(el('ellipse',{cx:F.px(cl.c[0]),cy:F.py(cl.c[1]),rx:F.px(rx)-F.px(0),ry:F.py(0)-F.py(ry),style:`fill:none;stroke:${COLOURS[k]};stroke-width:1;opacity:.5`}));
  }
  F.g.append(el('rect',{x:F.px(cl.c[0])-5,y:F.py(cl.c[1])-5,width:10,height:10,style:`fill:${COLOURS[k]};stroke:var(--ink);stroke-width:1`}));
 });
 // Each round's local paths, then the server's iterates.
 r.locals.forEach(paths=>paths.forEach((q,k)=>F.g.append(line(q,`stroke:${COLOURS[k]};stroke-width:1.2;opacity:.75`))));
 F.g.append(line(r.iterates,'stroke:var(--mint);stroke-width:2.5'));
 for(const t of r.iterates)F.g.append(el('circle',{cx:F.px(t[0]),cy:F.py(t[1]),r:2.5,style:'fill:var(--mint)'}));
 const [sx,sy]=[F.px(r.star[0]),F.py(r.star[1])],star=[];
 for(let i=0;i<10;i++){const a=-Math.PI/2+i*Math.PI/5,rad=i%2?4:9;star.push(`${i?'L':'M'}${(sx+rad*Math.cos(a)).toFixed(1)},${(sy+rad*Math.sin(a)).toFixed(1)}`);}
 F.g.append(el('path',{d:star.join('')+'Z',style:'fill:var(--ink);stroke:var(--bg);stroke-width:1'}));
 F.g.append(el('circle',{cx:F.px(r.fixed[0]),cy:F.py(r.fixed[1]),r:8,style:'fill:none;stroke:var(--mint);stroke-width:2.5'}));
 $('fl-star').textContent=pt(r.star);$('fl-fixed').textContent=pt(r.fixed);
 $('fl-drift').textContent=r.drift.toFixed(3);$('fl-gap').textContent=Math.max(0,r.gap).toFixed(4);
 $('fl-p').textContent=`${r.p[0].toFixed(2)} and ${r.p[1].toFixed(2)}`;
}
EIn.addEventListener('input',draw);shareIn.addEventListener('input',draw);
$('fl-reset').addEventListener('click',()=>{EIn.value=DEFAULTS.E;shareIn.value=DEFAULTS.share;draw();});
onWidthChange(svg,draw);
draw();
