// Controller for the influence figure. The fits, influences and exact leave-one-out changes come from
// explainability-model.mjs.
import {model,fit,DEFAULTS as M} from './explainability-model.mjs';
import {el,frame,ticks,path,onWidthChange,show,minus} from './plot.js';

const $=id=>document.getElementById(id),dataSvg=$('ex-data'),scatter=$('ex-scatter'),my=$('ex-y'),xt=$('ex-xt'),yt=$('ex-yt');
const DEFAULTS={y:M.movedY,xt:M.xTest,yt:M.yTest,seed:M.seed};
let seed=DEFAULTS.seed;
const num=v=>minus(Math.abs(v)<5e-5?'0.0000':v.toFixed(4));
/** A symmetric axis limit at a 1, 2 or 5 step above m. */
const nice=m=>{const p=10**Math.floor(Math.log10(m)),f=m/p;return (f<=1?1:f<=2?2:f<=5?5:10)*p;};

function draw(){
 for(const input of [my,xt,yt])show(input,v=>minus((+v).toFixed(input===xt?2:1)));
 const r=model({movedY:+my.value,xTest:+xt.value,yTest:+yt.value,seed}),m=r.moved;
 $('ex-inf').textContent=num(m.influence);$('ex-est').textContent=num(m.estimate);$('ex-exact').textContent=num(m.exact);
 $('ex-lev').textContent=m.leverage.toFixed(3);$('ex-worst').textContent=num(r.worst);$('ex-seed').textContent=String(seed);
 // Upper plot: the data, the fit, the fit without the moved point, and the test point.
 const F=frame(dataSvg,{height:260,x0:-1,x1:1,y0:-2,y1:6,yticks:ticks(-2,6,4),xlabel:'input x',ylabel:'target y'});
 const line=th=>[[-1,th[0]-th[1]],[1,th[0]+th[1]]];
 const loo=fit(r.xs.slice(1),r.ys.slice(1));
 F.g.append(el('path',{d:path(F,line(loo)),style:'fill:none;stroke:var(--muted);stroke-width:1.5','stroke-dasharray':'5 4'}));
 F.g.append(el('path',{d:path(F,line(r.theta)),style:'fill:none;stroke:var(--mint);stroke-width:2'}));
 r.xs.forEach((x,i)=>F.g.append(el('circle',{cx:F.px(x),cy:F.py(r.ys[i]),r:i===0?6:3.5,style:i===0?'fill:var(--warm)':'fill:var(--ink);opacity:0.75'})));
 const tx=F.px(r.test.x),ty=F.py(r.test.y);
 F.g.append(el('path',{d:`M${tx},${ty-7}L${tx+7},${ty}L${tx},${ty+7}L${tx-7},${ty}Z`,style:'fill:var(--violet)'}));
 // Lower plot: the influence estimate of each leave-one-out change against the exact change, with the line y = x.
 const all=r.rows.flatMap(q=>[q.estimate,q.exact]),R=nice(1.1*Math.max(1e-3,...all.map(Math.abs)));
 const S=frame(scatter,{height:280,x0:-R,x1:R,y0:-R,y1:R,yticks:ticks(-R,R,4),xticks:ticks(-R,R,4),xlabel:'estimate −I/n',ylabel:'exact change'});
 S.g.append(el('line',{x1:S.px(-R),y1:S.py(-R),x2:S.px(R),y2:S.py(R),style:'stroke:var(--muted);stroke-width:1.2','stroke-dasharray':'5 4'}));
 r.rows.forEach((q,i)=>S.g.append(el('circle',{cx:S.px(q.estimate),cy:S.py(q.exact),r:i===0?6:3.5,style:i===0?'fill:var(--warm)':'fill:var(--ink);opacity:0.75'})));
}
for(const input of [my,xt,yt])input.addEventListener('input',draw);
$('ex-new').addEventListener('click',()=>{seed+=1;draw();});
$('ex-reset').addEventListener('click',()=>{my.value=DEFAULTS.y;xt.value=DEFAULTS.xt;yt.value=DEFAULTS.yt;seed=DEFAULTS.seed;draw();});
onWidthChange(dataSvg,draw);
draw();
