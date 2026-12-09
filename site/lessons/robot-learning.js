// Controller for the latent-action figure. The demonstrations, the learned direction field and the decoded motions
// come from robot-learning-model.mjs. The joystick slider sets z; the buttons apply it once or ten times.
import {figure,LIM,DEFAULTS as M} from './robot-learning-model.mjs';
import {el,frame,ticks,onWidthChange,show,minus} from './plot.js';

const $=id=>document.getElementById(id),svg=$('rb-plot'),zIn=$('rb-z');
const DEFAULTS={z:M.z,seed:M.seed},HEIGHT=360,SHOW=3;
let seed=DEFAULTS.seed,history=[];
const num=v=>minus(v.toFixed(2));

function arrow(F,[x,y],[dx,dy],style,head=5){
 const x1=F.px(x),y1=F.py(y),x2=F.px(x+dx),y2=F.py(y+dy),L=Math.hypot(x2-x1,y2-y1);
 if(L<1)return el('g');
 const ux=(x2-x1)/L,uy=(y2-y1)/L,h=Math.min(head,L*0.6);
 return el('path',{d:`M${x1},${y1}L${x2},${y2}M${x2-h*ux+h*0.6*uy},${y2-h*uy-h*0.6*ux}L${x2},${y2}L${x2-h*ux-h*0.6*uy},${y2-h*uy+h*0.6*ux}`,style:`fill:none;stroke-linecap:round;stroke-linejoin:round;${style}`});
}
function draw(){
 show(zIn,v=>num(+v));
 const z=+zIn.value,r=figure({seed,history,z});
 // Equal scales on both axes: the square [−LIM, LIM]² is always shown, and the longer side shows more.
 const probe=frame(svg,{height:HEIGHT,x0:-LIM,x1:LIM,y0:-LIM,y1:LIM,xlabel:'x₁',ylabel:'x₂'});
 const pw=probe.W-probe.l-probe.r,ph=probe.H-probe.t-probe.b,X=LIM*Math.max(1,pw/ph),Y=LIM*Math.max(1,ph/pw);
 const F=frame(svg,{height:HEIGHT,x0:-X,x1:X,y0:-Y,y1:Y,yticks:ticks(-Y,Y,4),xlabel:'x₁',ylabel:'x₂'});
 const line=(pts,style)=>el('path',{d:pts.map(([x,y],i)=>`${i?'L':'M'}${F.px(x).toFixed(1)},${F.py(y).toFixed(1)}`).join(''),style:`fill:none;${style}`});
 for(const p of r.paths)F.g.append(line(p,'stroke:var(--violet);stroke-width:1.2;opacity:.45'));
 for(const f of r.field)F.g.append(arrow(F,f.p,[0.32*f.u[0],0.32*f.u[1]],'stroke:var(--muted);stroke-width:1.2;opacity:.8',4));
 F.g.append(line(r.path,'stroke:var(--mint);stroke-width:2.5'));
 F.g.append(arrow(F,r.here,[SHOW*r.action[0],SHOW*r.action[1]],'stroke:var(--warm);stroke-width:2.5',7));
 F.g.append(el('circle',{cx:F.px(r.here[0]),cy:F.py(r.here[1]),r:6,style:'fill:var(--mint);stroke:var(--ink);stroke-width:1.5'}));
 $('rb-pos').textContent=`(${num(r.here[0])}, ${num(r.here[1])})`;
 $('rb-action').textContent=`(${minus(r.action[0].toFixed(3))}, ${minus(r.action[1].toFixed(3))})`;
 $('rb-share').textContent=r.map?r.map.explained.toFixed(3):'no nearby data';
 $('rb-steps').textContent=String(history.length);
}
const push=n=>{for(let i=0;i<n;i++)history.push(+zIn.value);draw();};
zIn.addEventListener('input',draw);
$('rb-once').addEventListener('click',()=>push(1));
$('rb-ten').addEventListener('click',()=>push(10));
$('rb-new').addEventListener('click',()=>{seed+=1;history=[];draw();});
$('rb-reset').addEventListener('click',()=>{zIn.value=DEFAULTS.z;seed=DEFAULTS.seed;history=[];draw();});
onWidthChange(svg,draw);
draw();
