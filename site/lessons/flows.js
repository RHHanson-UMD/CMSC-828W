// Controller for the coupling-layer figure. The layer, its Jacobian, its inverse and the log-density come from
// flows-model.mjs.
import {forward,jacobian,logDet,logDensity,scale,shift,warpedGrid} from './flows-model.mjs';
import {el,frame,ticks,path,onWidthChange,show} from './plot.js';

const $=id=>document.getElementById(id),svg=$('flow-plot');
const A=$('flow-a'),B=$('flow-b'),X1=$('flow-x1'),X2=$('flow-x2');
const DEFAULTS={a:0.8,b:0.5,x1:1,x2:0.5},LIM=2;
const fmt=v=>v.toFixed(3).replace(/^-/,'−'),num=v=>String(+(+v).toFixed(2)).replace(/^-/,'−');

function draw(){
 for(const r of [A,B,X1,X2])show(r,num);
 const a=+A.value,b=+B.value,x=[+X1.value,+X2.value],z=forward(x,a,b),J=jacobian(x,a,b);
 $('flow-z').textContent=`(${fmt(z[0])}, ${fmt(z[1])})`;
 $('flow-st').textContent=`${fmt(scale(a,x[0]))}, ${fmt(shift(b,x[0]))}`;
 $('flow-jac').textContent=`[${fmt(J[0][0])}, ${fmt(J[0][1])}; ${fmt(J[1][0])}, ${fmt(J[1][1])}]`;
 $('flow-det').textContent=fmt(Math.exp(logDet(x,a)));$('flow-logp').textContent=fmt(logDensity(x,a,b));
 const g=warpedGrid(a,b,LIM,9,80);
 const reach=Math.max(3,...g.horizontal.flat().map(p=>Math.abs(p[1])),Math.abs(z[1])),Y=Math.ceil(reach);
 const F=frame(svg,{height:340,x0:-2.5,x1:2.5,y0:-Y,y1:Y,xticks:ticks(-2,2,4),yticks:ticks(-Y,Y,4),xlabel:'first coordinate',ylabel:'second coordinate'});
 const line=(pts,style)=>F.g.append(el('path',{d:path(F,pts),style:'fill:none;'+style}));
 for(let i=0;i<9;i++){const c=-LIM+2*LIM*i/8;line([[-LIM,c],[LIM,c]],'stroke:var(--muted);stroke-width:1;stroke-dasharray:4 4;opacity:.7');line([[c,-LIM],[c,LIM]],'stroke:var(--muted);stroke-width:1;stroke-dasharray:4 4;opacity:.7');}
 for(const pts of [...g.horizontal,...g.vertical])line(pts,'stroke:var(--mint);stroke-width:1.6');
 F.g.append(el('line',{x1:F.px(x[0]),y1:F.py(x[1]),x2:F.px(z[0]),y2:F.py(z[1]),style:'stroke:var(--warm);stroke-width:1.4'}));
 F.g.append(el('circle',{cx:F.px(x[0]),cy:F.py(x[1]),r:6,style:'fill:var(--surface);stroke:var(--warm);stroke-width:2.2'}));
 F.g.append(el('circle',{cx:F.px(z[0]),cy:F.py(z[1]),r:6,style:'fill:var(--warm)'}));
}
for(const r of [A,B,X1,X2])r.addEventListener('input',draw);
$('flow-identity').addEventListener('click',()=>{A.value=0;B.value=0;draw();});
$('flow-reset').addEventListener('click',()=>{A.value=DEFAULTS.a;B.value=DEFAULTS.b;X1.value=DEFAULTS.x1;X2.value=DEFAULTS.x2;draw();});
onWidthChange(svg,draw);
draw();
