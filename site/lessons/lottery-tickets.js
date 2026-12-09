// Controller for the pruning figure. The schedule and the toy pruning live in lottery-tickets-model.mjs.
import {curves} from './lottery-tickets-model.mjs';
import {el,frame,ticks,clear,widthOf,onWidthChange,show} from './plot.js';

const $=id=>document.getElementById(id),svg=$('lt-plot'),grid=$('lt-grid'),p=$('lt-p'),k=$('lt-k');
const DEFAULTS={p:0.2,k:5},ROUNDS=15;

function draw(){
 show(p);show(k);
 const c=curves(+p.value,ROUNDS),r=+k.value,mask=c.masks[r];
 $('lt-exact').textContent=(+c.exact[r].toFixed(4)).toString();
 $('lt-toy').textContent=`${mask.filter(Boolean).length} of 100`;
 $('lt-min').textContent=Math.min(...c.weights.filter((_,i)=>mask[i]).map(Math.abs)).toFixed(3);
 const F=frame(svg,{height:260,x0:0,x1:ROUNDS,y0:0,y1:1,yticks:ticks(0,1,5),xticks:ticks(0,ROUNDS,5),xlabel:'round k',ylabel:'fraction left'});
 F.g.append(el('line',{x1:F.px(r),x2:F.px(r),y1:F.py(0),y2:F.py(1),style:'stroke:var(--muted);stroke-width:1.2','stroke-dasharray':'5 4'}));
 F.g.append(el('path',{d:c.exact.map((v,i)=>`${i?'L':'M'}${F.px(i).toFixed(1)},${F.py(v).toFixed(1)}`).join(''),style:'fill:none;stroke:var(--mint);stroke-width:2'}));
 c.exact.forEach((v,i)=>F.g.append(el('circle',{cx:F.px(i),cy:F.py(v),r:i===r?6:3.5,style:'fill:var(--mint)'})));
 c.toy.forEach((v,i)=>F.g.append(el('rect',{x:F.px(i)-4,y:F.py(v)-4,width:8,height:8,style:'fill:none;stroke:var(--warm);stroke-width:1.8'})));
 // The toy layer as a 10 × 10 grid of squares, no text.
 clear(grid);
 const W=widthOf(grid),cell=Math.min(30,Math.floor(W/10)),H=cell*10;
 grid.setAttribute('viewBox',`0 0 ${W} ${H}`);grid.setAttribute('width',W);grid.setAttribute('height',H);
 const big=Math.max(...c.weights.map(Math.abs)),g=el('g',{'aria-hidden':'true'});
 c.weights.forEach((w,i)=>{
  const x=(i%10)*cell+1,y=Math.floor(i/10)*cell+1,s=cell-3;
  g.append(mask[i]?el('rect',{x,y,width:s,height:s,rx:3,style:`fill:${w>0?'var(--mint)':'var(--warm)'};opacity:${(0.25+0.75*Math.abs(w)/big).toFixed(2)}`})
   :el('rect',{x:x+0.5,y:y+0.5,width:s-1,height:s-1,rx:3,style:'fill:none;stroke:var(--faint);stroke-width:1'}));
 });
 grid.append(g);
}
for(const input of [p,k])input.addEventListener('input',draw);
$('lt-reset').addEventListener('click',()=>{p.value=DEFAULTS.p;k.value=DEFAULTS.k;draw();});
onWidthChange(svg,draw);
draw();
