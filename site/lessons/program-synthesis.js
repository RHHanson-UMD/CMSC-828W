// Controller for the enumerative-search figure. Parsing, the search and the program counts come from
// program-synthesis-model.mjs. The examples field is read when Search is pressed (or Enter is typed in it) and when a
// preset is chosen; the size slider reruns the search at once.
import {figure,pretty,PRESETS,DEFAULTS} from './program-synthesis-model.mjs';
import {el,frame,powerTicks,onWidthChange,show,minus} from './plot.js';

const $=id=>document.getElementById(id),svg=$('ps-plot'),sizeIn=$('ps-size'),examplesIn=$('ps-examples');
let examples=DEFAULTS.examples;
const SERIES=[['all','var(--muted)'],['built','var(--violet)'],['kept','var(--mint)']];
const count=n=>n.toLocaleString('en-US');

function draw(){
 show(sizeIn);
 const maxSize=+sizeIn.value,r=figure({examples,maxSize});
 $('ps-status').textContent=r.error??(r.program?`found at size ${r.size}`:`none up to size ${maxSize}`);
 $('ps-program').textContent=r.error?'—':r.program?minus(pretty(r.program)):'none';
 $('ps-built').textContent=r.error?'—':count(r.totalBuilt);
 $('ps-kept').textContent=r.error?'—':count(r.stats.reduce((t,s)=>t+s.kept,0));
 $('ps-all').textContent=r.error?'—':count(r.totalAll);
 const sizes=[];for(let s=1;s<=maxSize;s+=2)sizes.push(s);
 const F=frame(svg,{height:300,x0:0,x1:maxSize+1,y0:0,y1:7,xticks:sizes.map(s=>[s,String(s)]),yticks:powerTicks(0,7),xlabel:'program size (nodes)',ylabel:'programs (log scale)'});
 if(r.error)return;
 const slot=(F.px(2)-F.px(0))*0.8,bar=slot/SERIES.length;
 for(const row of r.stats)SERIES.forEach(([key,colour],i)=>{
  const v=row[key];if(!(v>0))return;
  const x=F.px(row.size)-slot/2+i*bar,y=F.py(Math.log10(v));
  F.g.append(el('rect',{x:x+1,y,width:Math.max(1,bar-2),height:F.py(0)-y,style:`fill:${colour};opacity:${key==='all'?0.45:0.9}`}));
 });
 if(r.program){
  const x=F.px(r.size);
  F.g.append(el('line',{x1:x,x2:x,y1:F.py(7),y2:F.py(0),style:'stroke:var(--warm);stroke-width:2','stroke-dasharray':'5 4'}));
 }
}
function runSearch(){examples=examplesIn.value;draw();}
$('ps-run').addEventListener('click',runSearch);
examplesIn.addEventListener('keydown',e=>{if(e.key==='Enter'){e.preventDefault();runSearch();}});
document.querySelectorAll('[data-preset]').forEach((b,i)=>b.addEventListener('click',()=>{examplesIn.value=PRESETS[i].examples;runSearch();}));
sizeIn.addEventListener('input',draw);
$('ps-reset').addEventListener('click',()=>{sizeIn.value=DEFAULTS.maxSize;examplesIn.value=DEFAULTS.examples;runSearch();});
onWidthChange(svg,draw);
examplesIn.value=examples;
draw();
