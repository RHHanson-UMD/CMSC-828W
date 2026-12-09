// Controller for the density-ratio figure. Samples, the logistic fit, the ratio rule and importance weighting come
// from controllable-generation-model.mjs.
import {samples,fitLogistic,logOdds,fittedLogRatio,trueLogRatio,logNormal,ratioFromD,importanceMean} from './controllable-generation-model.mjs';
import {el,frame,ticks,path,onWidthChange,show} from './plot.js';

const $=id=>document.getElementById(id),dens=$('dr-dens'),ratio=$('dr-ratio'),M=$('dr-m'),S=$('dr-s'),P=$('dr-pi');
const DEFAULTS={m:1,s:1,pi:0.5,seed:1},N=1000,LO=-4,HI=6,YR=6;let seed=DEFAULTS.seed;
const num=v=>String(+(+v).toFixed(2)),fmt=(v,d=3)=>v.toFixed(d).replace(/^-/,'−');

function draw(){
 show(M,num);show(S,num);show(P,num);
 const m=+M.value,s=+S.value,nP=Math.round(N*+P.value),nQ=N-nP,d=samples(seed,nP,nQ,m,s),w=fitLogistic(d);
 const mid=m/2,D=1/(1+Math.exp(-logOdds(w,mid)));
 $('dr-n').textContent=`${nP}, ${nQ}`;
 $('dr-mid').textContent=`${fmt(D)}, ${fmt(ratioFromD(D,nP/N))}`;$('dr-true').textContent=fmt(Math.exp(trueLogRatio(mid,m,s)));
 const est=importanceMean(d.xq,x=>fittedLogRatio(w,x,nP,nQ));
 $('dr-mean').textContent=`${fmt(est.mean)} (true ${fmt(m,2)})`;$('dr-ess').textContent=`${Math.round(est.ess)} of ${nQ}`;
 $('dr-seed').textContent=String(seed);
 const xs=[];for(let i=0;i<=300;i++)xs.push(LO+(HI-LO)*i/300);
 const pd=xs.map(x=>Math.exp(logNormal(x,m,s))),qd=xs.map(x=>Math.exp(logNormal(x,0,1))),y1=Math.ceil(Math.max(...pd,...qd)*10)/10+0.1;
 const F=frame(dens,{height:220,x0:LO,x1:HI,y0:0,y1,xticks:ticks(LO,HI,5),yticks:ticks(0,y1,3),xlabel:'x',ylabel:'density'});
 F.g.append(el('path',{d:path(F,xs.map((x,i)=>[x,pd[i]])),style:'fill:none;stroke:var(--mint);stroke-width:2.4'}));
 F.g.append(el('path',{d:path(F,xs.map((x,i)=>[x,qd[i]])),style:'fill:none;stroke:var(--warm);stroke-width:2.4'}));
 for(const x of d.xp.slice(0,200))F.g.append(el('line',{x1:F.px(x),x2:F.px(x),y1:F.py(y1),y2:F.py(y1)+8,style:'stroke:var(--mint);stroke-width:1;opacity:.6'}));
 for(const x of d.xq.slice(0,200))F.g.append(el('line',{x1:F.px(x),x2:F.px(x),y1:F.py(0),y2:F.py(0)-8,style:'stroke:var(--warm);stroke-width:1;opacity:.6'}));
 const G=frame(ratio,{height:260,x0:LO,x1:HI,y0:-YR,y1:YR,xticks:ticks(LO,HI,5),yticks:ticks(-YR,YR,4),xlabel:'x',ylabel:'log density ratio'});
 const curve=(f,style)=>G.g.append(el('path',{d:path(G,xs.map(x=>[x,Math.max(-3*YR,Math.min(3*YR,f(x)))])),style:'fill:none;'+style}));
 curve(x=>logOdds(w,x),'stroke:var(--muted);stroke-width:1.8;stroke-dasharray:6 4');
 curve(x=>trueLogRatio(x,m,s),'stroke:var(--ink);stroke-width:2.2');
 curve(x=>fittedLogRatio(w,x,nP,nQ),'stroke:var(--violet);stroke-width:2.4');
}
for(const r of [M,S,P])r.addEventListener('input',draw);
$('dr-new').addEventListener('click',()=>{seed+=1;draw();});
$('dr-reset').addEventListener('click',()=>{M.value=DEFAULTS.m;S.value=DEFAULTS.s;P.value=DEFAULTS.pi;seed=DEFAULTS.seed;draw();});
onWidthChange(dens,draw);
draw();
