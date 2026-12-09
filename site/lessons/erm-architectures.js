// Controller for the parameter-count figure. The counting lives in erm-architectures-model.mjs.
import {comparison} from './erm-architectures-model.mjs';
import {el,frame,powerTicks,onWidthChange,show} from './plot.js';

const $=id=>document.getElementById(id),svg=$('erm-plot'),k=$('erm-k');
const DEFAULT_K=16,fmt=n=>Math.round(n).toLocaleString('en-US');
const BARS=[['conv','Conv 3×3','var(--mint)'],['dense','Dense, k','var(--violet)'],['denseSameShape','Dense, full','var(--warm)']];

function draw(){
 show(k);
 const c=comparison(+k.value);
 $('erm-conv').textContent=fmt(c.conv);$('erm-dense').textContent=fmt(c.dense);$('erm-full').textContent=fmt(c.denseSameShape);
 $('erm-ratio').textContent=fmt(c.denseSameShape/c.conv);
 const F=frame(svg,{height:200,x0:0,x1:9,y0:-0.5,y1:2.5,xticks:powerTicks(0,9),yticks:BARS.map(([,label],i)=>[2-i,label]),xlabel:'parameters (log scale)'});
 BARS.forEach(([key,,colour],i)=>{
  const y=2-i,x=Math.log10(c[key]);
  F.g.append(el('rect',{x:F.px(0),y:F.py(y+0.3),width:Math.max(1,F.px(x)-F.px(0)),height:F.py(y-0.3)-F.py(y+0.3),style:`fill:${colour};opacity:.85`}));
 });
}
k.addEventListener('input',draw);
$('erm-reset').addEventListener('click',()=>{k.value=DEFAULT_K;draw();});
onWidthChange(svg,draw);
draw();
