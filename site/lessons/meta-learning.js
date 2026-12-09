// Controller for the prototype classifier figure. Sampling, prototypes and classification come from
// meta-learning-model.mjs. A click on the plot, or the Add point button with the x, y and class fields, adds a
// support point of the chosen class.
import {figure,classify,LIM} from './meta-learning-model.mjs';
import {el,frame,ticks,onWidthChange,show,minus} from './plot.js';

const $=id=>document.getElementById(id),svg=$('ml-plot'),shots=$('ml-shots'),cls=$('ml-class'),px=$('ml-x'),py=$('ml-y');
const DEFAULTS={shots:2,seed:1},HEIGHT=360,CELL=12,COLOURS=['var(--mint)','var(--warm)','var(--violet)'];
let seed=DEFAULTS.seed,added=[],F=null,view=null;
const num=v=>minus(v.toFixed(2));

/** A class's mark: circle, square or triangle, of half-size s. */
function mark(c,x,y,s,style){
 if(c===0)return el('circle',{cx:x,cy:y,r:s,style});
 if(c===1)return el('rect',{x:x-s*0.9,y:y-s*0.9,width:1.8*s,height:1.8*s,style});
 return el('path',{d:`M${x},${y-1.15*s}L${x+s},${y+0.75*s}L${x-s},${y+0.75*s}Z`,style});
}
function draw(){
 show(shots);
 const r=figure({seed,shots:+shots.value,added});
 // Equal scales on both axes, so the boundaries between regions (perpendicular bisectors) look perpendicular: the
 // square [−4, 4]² is always shown, and the longer side of the plot shows more.
 const probe=frame(svg,{height:HEIGHT,x0:-LIM,x1:LIM,y0:-LIM,y1:LIM,xlabel:'x₁',ylabel:'x₂'});
 const pw=probe.W-probe.l-probe.r,ph=probe.H-probe.t-probe.b,X=LIM*Math.max(1,pw/ph),Y=LIM*Math.max(1,ph/pw);
 view={X,Y};
 F=frame(svg,{height:HEIGHT,x0:-X,x1:X,y0:-Y,y1:Y,yticks:ticks(-Y,Y,4),xlabel:'x₁',ylabel:'x₂'});
 // Decision regions: each cell of about CELL px takes the colour of the prototype nearest its centre.
 const nx=Math.ceil((F.px(X)-F.px(-X))/CELL),ny=Math.ceil((F.py(-Y)-F.py(Y))/CELL),sx=2*X/nx,sy=2*Y/ny;
 for(let i=0;i<nx;i++)for(let j=0;j<ny;j++){
  const c=classify([-X+(i+0.5)*sx,-Y+(j+0.5)*sy],r.protos);
  if(c>=0)F.g.append(el('rect',{x:F.px(-X+i*sx),y:F.py(-Y+(j+1)*sy),width:F.px(sx)-F.px(0)+0.5,height:F.py(0)-F.py(sy)+0.5,style:`fill:${COLOURS[c]};opacity:.14`}));
 }
 for(const p of r.query)F.g.append(mark(p.y,F.px(p.x[0]),F.py(p.x[1]),2.6,`fill:none;stroke:${COLOURS[p.y]};stroke-width:1;opacity:.6`));
 for(const p of r.support)F.g.append(mark(p.y,F.px(p.x[0]),F.py(p.x[1]),5,`fill:${COLOURS[p.y]};stroke:${p.added?'var(--ink)':'none'};stroke-width:1.5`));
 r.protos.forEach((c,n)=>{if(c)F.g.append(mark(n,F.px(c[0]),F.py(c[1]),9,`fill:${COLOURS[n]};stroke:var(--ink);stroke-width:2.5`));});
 $('ml-acc').textContent=`${Math.round(100*r.accuracy)}% of ${r.query.length}`;
 $('ml-count').textContent=`${r.support.length} (${added.length} added)`;
 r.protos.forEach((c,n)=>{$(`ml-proto-${n}`).textContent=c?`(${num(c[0])}, ${num(c[1])})`:'none';});
}
const add=(x,y)=>{added.push({x:[x,y],y:+cls.value});draw();};
$('ml-add').addEventListener('click',()=>{
 const x=Number(px.value),y=Number(py.value);
 if(Number.isFinite(x)&&Number.isFinite(y)&&px.value!==''&&py.value!=='')add(Math.max(-LIM,Math.min(LIM,x)),Math.max(-LIM,Math.min(LIM,y)));
});
svg.addEventListener('click',e=>{
 if(!F)return;
 const box=svg.getBoundingClientRect(),sx=(e.clientX-box.left)*F.W/box.width,sy=(e.clientY-box.top)*F.H/box.height;
 if(sx<F.l||sx>F.W-F.r||sy<F.t||sy>F.H-F.b)return;
 // Invert the frame's maps px and py; points outside the square [−4, 4]² are moved to its edge.
 const x=-view.X+(sx-F.l)/(F.W-F.l-F.r)*2*view.X,y=view.Y-(sy-F.t)/(F.H-F.t-F.b)*2*view.Y;
 add(+Math.max(-LIM,Math.min(LIM,x)).toFixed(2),+Math.max(-LIM,Math.min(LIM,y)).toFixed(2));
});
for(const input of [px,py])input.addEventListener('keydown',e=>{if(e.key==='Enter'){e.preventDefault();$('ml-add').click();}});
svg.style.cursor='crosshair';
shots.addEventListener('input',draw);
$('ml-undo').addEventListener('click',()=>{added.pop();draw();});
$('ml-new').addEventListener('click',()=>{seed+=1;draw();});
$('ml-reset').addEventListener('click',()=>{shots.value=DEFAULTS.shots;seed=DEFAULTS.seed;added=[];cls.value='0';px.value='0';py.value='0';draw();});
onWidthChange(svg,draw);
draw();
