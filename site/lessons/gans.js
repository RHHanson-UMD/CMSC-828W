// Controller for the optimal-discriminator figure. Densities, D*, the JSD, C(G) and W1 come from gans-model.mjs.
import {curves,jsd,cOfG,w1} from './gans-model.mjs';
import {el,frame,ticks,path,onWidthChange,show} from './plot.js';

const $=id=>document.getElementById(id),dens=$('gan-dens'),disc=$('gan-d'),mean=$('gan-m'),sd=$('gan-s');
const DEFAULTS={m:-1,s:0.6},LO=-5,HI=7;
const fmt=v=>v.toFixed(3).replace(/^-/,'−'),num=v=>String(+(+v).toFixed(2)).replace(/^-/,'−');

function draw(){
 show(mean,num);show(sd,num);
 const g={mean:+mean.value,sd:+sd.value},c=curves(g,LO,HI),j=jsd(g);
 $('gan-jsd').textContent=fmt(j);$('gan-share').textContent=`${Math.round(100*j/Math.log(2))}%`;
 $('gan-c').textContent=fmt(cOfG(g));$('gan-w1').textContent=fmt(w1(g));
 const top=Math.max(...c.data,...c.gen),y1=Math.ceil(top*10)/10;
 const F=frame(dens,{height:220,x0:LO,x1:HI,y0:0,y1,xticks:ticks(LO,HI,6),yticks:ticks(0,y1,3),xlabel:'x',ylabel:'density'});
 F.g.append(el('path',{d:path(F,c.x.map((x,i)=>[x,c.data[i]])),style:'fill:none;stroke:var(--mint);stroke-width:2.4'}));
 F.g.append(el('path',{d:path(F,c.x.map((x,i)=>[x,c.gen[i]])),style:'fill:none;stroke:var(--warm);stroke-width:2.4'}));
 const G=frame(disc,{height:200,x0:LO,x1:HI,y0:0,y1:1,xticks:ticks(LO,HI,6),yticks:ticks(0,1,2),xlabel:'x',ylabel:'D*(x)'});
 G.g.append(el('line',{x1:G.px(LO),x2:G.px(HI),y1:G.py(0.5),y2:G.py(0.5),style:'stroke:var(--muted);stroke-width:1.2','stroke-dasharray':'6 4'}));
 G.g.append(el('path',{d:path(G,c.x.map((x,i)=>[x,c.d[i]])),style:'fill:none;stroke:var(--violet);stroke-width:2.4'}));
}
mean.addEventListener('input',draw);sd.addEventListener('input',draw);
$('gan-match').addEventListener('click',()=>{mean.value=1;sd.value=1;draw();});
$('gan-reset').addEventListener('click',()=>{mean.value=DEFAULTS.m;sd.value=DEFAULTS.s;draw();});
onWidthChange(dens,draw);
draw();
