// Controller for the leave-one-domain-out figure. The table, the summaries and the winners live in
// ood-generalization-model.mjs.
import {table,MODELS,DOMAINS} from './ood-generalization-model.mjs';
import {el,frame,ticks,onWidthChange,show} from './plot.js';

const $=id=>document.getElementById(id),svg=$('ood-plot'),shift=$('ood-shift'),summary=$('ood-summary');
const DEFAULTS={shift:0.8,summary:'avg',seed:1},COLOURS=['var(--mint)','var(--warm)','var(--violet)'];let seed=DEFAULTS.seed;
const one=v=>v.toFixed(1),name=m=>MODELS[m].replace('model','Model');

function marker(F,m,d,a){
 const x=F.px(d+1),y=F.py(a),style=`fill:${COLOURS[m]}`;
 if(m===0)return el('circle',{cx:x,cy:y,r:4.5,style});
 if(m===1)return el('rect',{x:x-4,y:y-4,width:8,height:8,style});
 return el('path',{d:`M${x},${y-5.5}L${x+5},${y+3.5}L${x-5},${y+3.5}Z`,style});
}
function draw(){
 show(shift,v=>(+v).toFixed(2));
 const r=table(+shift.value,seed),worst=summary.value==='worst',chosen=worst?r.min:r.avg,lead=worst?r.bestWorst:r.bestAvg;
 $('ood-best').textContent=`${name(lead)} (${one(chosen[lead])})`;
 $('ood-both').textContent=`${name(r.bestAvg)} / ${name(r.bestWorst)}`;$('ood-seed').textContent=String(seed);
 // The table: one row per held-out domain, then the two summaries; the leader of each summary in bold.
 const cell=(v,bold)=>`<td>${bold?'<strong>':''}${one(v)}${bold?'</strong>':''}</td>`;
 $('ood-table').tBodies[0].innerHTML=DOMAINS.map((d,i)=>`<tr><th scope="row">Domain ${d}</th>${r.acc.map(row=>cell(row[i],false)).join('')}</tr>`).join('')
  +`<tr><th scope="row">Average</th>${r.avg.map((v,m)=>cell(v,m===r.bestAvg)).join('')}</tr>`
  +`<tr><th scope="row">Worst domain</th>${r.min.map((v,m)=>cell(v,m===r.bestWorst)).join('')}</tr>`;
 const F=frame(svg,{height:300,x0:0.5,x1:4.5,y0:50,y1:100,xticks:DOMAINS.map((d,i)=>[i+1,d]),yticks:ticks(50,100,5),xlabel:'held-out domain',ylabel:'accuracy (%)'});
 r.acc.forEach((row,m)=>{
  F.g.append(el('line',{x1:F.px(0.5),x2:F.px(4.5),y1:F.py(chosen[m]),y2:F.py(chosen[m]),style:`stroke:${COLOURS[m]};stroke-width:${m===lead?2.2:1.2}`,'stroke-dasharray':'6 4'}));
  F.g.append(el('path',{d:row.map((a,d)=>`${d?'L':'M'}${F.px(d+1).toFixed(1)},${F.py(a).toFixed(1)}`).join(''),style:`fill:none;stroke:${COLOURS[m]};stroke-width:1.8`}));
  row.forEach((a,d)=>F.g.append(marker(F,m,d,a)));
 });
}
shift.addEventListener('input',draw);
summary.addEventListener('change',draw);
$('ood-new').addEventListener('click',()=>{seed+=1;draw();});
$('ood-reset').addEventListener('click',()=>{shift.value=DEFAULTS.shift;summary.value=DEFAULTS.summary;seed=DEFAULTS.seed;draw();});
onWidthChange(svg,draw);
draw();
