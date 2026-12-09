// Controller for the partition-vote figure. Votes, the certificate and the worst-case attack live in poisoning-model.mjs.
import {votes,attack,certifiedCount,CLASSES} from './poisoning-model.mjs';
import {el,frame,ticks,clear,widthOf,onWidthChange,show} from './plot.js';

const $=id=>document.getElementById(id),svg=$('poi-bars'),grid=$('poi-grid'),m=$('poi-m');
const DEFAULTS={m:0,seed:1},K=50,COLOURS=['var(--mint)','var(--warm)','var(--violet)'];let seed=DEFAULTS.seed,v=votes(seed,K);

function draw(){
 show(m);
 const r=attack(v,+m.value),cert=certifiedCount(r.before);
 $('poi-counts').textContent=r.before.map((x,c)=>`${CLASSES[c]} ${x}`).join(', ');
 $('poi-gap').textContent=`${r.before[r.original]} − ${r.before[r.target]} = ${r.before[r.original]-r.before[r.target]}`;
 $('poi-cert').textContent=String(cert);
 $('poi-pred').textContent=`${CLASSES[r.prediction]} (${r.after.map((x,c)=>`${CLASSES[c]} ${x}`).join(', ')})${r.flipped?': flipped':''}`;
 $('poi-seed').textContent=String(seed);
 // Vote counts: outlines before the attack, filled bars after it.
 const F=frame(svg,{height:260,x0:0,x1:3,y0:0,y1:K,yticks:ticks(0,K,5),xticks:CLASSES.map((c,i)=>[i+0.5,c]),xlabel:'class',ylabel:'votes'});
 const bw=(F.px(1)-F.px(0))*0.5;
 r.after.forEach((x,c)=>F.g.append(el('rect',{x:F.px(c+0.5)-bw/2,y:F.py(x),width:bw,height:F.py(0)-F.py(x),style:`fill:${COLOURS[c]};opacity:.85`})));
 r.before.forEach((x,c)=>F.g.append(el('rect',{x:F.px(c+0.5)-bw/2-4,y:F.py(x),width:bw+8,height:F.py(0)-F.py(x),style:'fill:none;stroke:var(--ink);stroke-width:1.2','stroke-dasharray':'4 3'})));
 // The partitions as a grid of squares coloured by vote; poisoned partitions get a heavy outline.
 clear(grid);
 const W=widthOf(grid),cell=Math.min(34,Math.floor(W/10)),H=cell*Math.ceil(K/10);
 grid.setAttribute('viewBox',`0 0 ${W} ${H}`);grid.setAttribute('width',W);grid.setAttribute('height',H);
 const g=el('g',{'aria-hidden':'true'}),hit=new Set(r.poisoned);
 r.votes.forEach((c,j)=>{
  const x=(j%10)*cell+2,y=Math.floor(j/10)*cell+2,s=cell-5;
  g.append(el('rect',{x,y,width:s,height:s,rx:3,style:`fill:${COLOURS[c]};opacity:${hit.has(j)?1:0.55}`}));
  if(hit.has(j))g.append(el('rect',{x:x-1,y:y-1,width:s+2,height:s+2,rx:4,style:'fill:none;stroke:var(--ink);stroke-width:2.5'}));
 });
 grid.append(g);
}
m.addEventListener('input',draw);
$('poi-new').addEventListener('click',()=>{seed+=1;v=votes(seed,K);draw();});
$('poi-reset').addEventListener('click',()=>{m.value=DEFAULTS.m;seed=DEFAULTS.seed;v=votes(seed,K);draw();});
onWidthChange(svg,draw);
draw();
