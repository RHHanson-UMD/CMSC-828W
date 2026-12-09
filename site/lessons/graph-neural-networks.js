// Controller for the message-passing figure. The graph, the mean-aggregation step and the limit come from
// graph-neural-networks-model.mjs. The slider sets the number of steps; the step button adds one.
import {figure,GRAPH,MAX_STEPS,DEFAULTS as M} from './graph-neural-networks-model.mjs';
import {el,clear,widthOf,onWidthChange,show,FONT} from './plot.js';

const $=id=>document.getElementById(id),svg=$('gn-plot'),stepsIn=$('gn-steps');
const DEFAULTS={steps:M.steps,seed:M.seed},H=280,R=19,PAD=34;
let seed=DEFAULTS.seed;

function draw(){
 show(stepsIn);
 const k=+stepsIn.value,r=figure({seed,steps:k}),W=widthOf(svg);
 clear(svg);svg.setAttribute('viewBox',`0 0 ${W} ${H}`);svg.setAttribute('width',W);svg.setAttribute('height',H);
 const px=x=>PAD+x*(W-2*PAD),py=y=>34+y*(H-68),g=el('g',{'aria-hidden':'true'});
 for(const [u,v] of GRAPH.edges)g.append(el('line',{x1:px(GRAPH.pos[u][0]),y1:py(GRAPH.pos[u][1]),x2:px(GRAPH.pos[v][0]),y2:py(GRAPH.pos[v][1]),style:'stroke:var(--line);stroke-width:2.5'}));
 const lo=Math.min(...r.h0),hi=Math.max(...r.h0);
 r.h.forEach((h,v)=>{
  const [x,y]=GRAPH.pos[v],cx=px(x),cy=py(y),t=hi>lo?(h-lo)/(hi-lo):0.5;
  g.append(el('circle',{cx,cy,r:R,style:'fill:var(--surface2);stroke:var(--line);stroke-width:1'}));
  g.append(el('circle',{cx,cy,r:R,style:`fill:var(--mint);fill-opacity:${(0.12+0.6*t).toFixed(3)};stroke:var(--mint);stroke-width:1.5`}));
  g.append(el('text',{x:cx,y:cy+4,'text-anchor':'middle','font-size':FONT,style:'fill:var(--ink);font-weight:600'},h.toFixed(2)));
  const below=y>0.6;
  g.append(el('text',{x:cx,y:below?cy+R+15:cy-R-6,'text-anchor':'middle','font-size':FONT,style:'fill:var(--muted)'},GRAPH.names[v]));
 });
 svg.append(g);
 $('gn-k').textContent=String(k);
 $('gn-spread').textContent=r.spread.toFixed(4);
 $('gn-limit').textContent=r.limit.toFixed(4);
 $('gn-mean').textContent=r.mean.toFixed(4);
 $('gn-start').textContent=r.h0.map((h,v)=>`${GRAPH.names[v]} ${h}`).join(', ');
 $('gn-step').disabled=k>=MAX_STEPS;
}
stepsIn.addEventListener('input',draw);
$('gn-step').addEventListener('click',()=>{stepsIn.value=Math.min(MAX_STEPS,+stepsIn.value+1);draw();});
$('gn-new').addEventListener('click',()=>{seed+=1;stepsIn.value=0;draw();});
$('gn-reset').addEventListener('click',()=>{seed=DEFAULTS.seed;stepsIn.value=DEFAULTS.steps;draw();});
onWidthChange(svg,draw);
draw();
