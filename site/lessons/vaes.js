// Controller for the one-dimensional ELBO explorer. Every quantity comes from vaes-model.mjs.
import {klStd,reconstruction,elbo,logEvidence,gap,bestEncoder,mcElbo,densities} from './vaes-model.mjs';
import {el,frame,ticks,path,onWidthChange,show} from './plot.js';

const $=id=>document.getElementById(id),svg=$('vae-plot'),bound=$('vae-bound');
const xs=$('vae-x'),mu=$('vae-mu'),sigma=$('vae-sigma'),beta=$('vae-beta');
const DEFAULTS={x:1.5,mu:0,sigma:1,beta:1,seed:1};let seed=DEFAULTS.seed;
const fmt=v=>(+v).toFixed(3).replace(/^-/,'−'),num=v=>String(+(+v).toFixed(2)).replace(/^-/,'−');

function draw(){
 for(const r of [xs,mu,sigma,beta])show(r,num);
 const x=+xs.value,m=+mu.value,s=+sigma.value,b=+beta.value,lp=logEvidence(x);
 $('vae-kl').textContent=fmt(klStd(m,s));$('vae-rec').textContent=fmt(reconstruction(x,m,s));
 $('vae-elbo').textContent=fmt(elbo(x,m,s));$('vae-logp').textContent=fmt(lp);
 $('vae-gap').textContent=fmt(gap(x,m,s));$('vae-obj').textContent=fmt(elbo(x,m,s,b));
 const mc=mcElbo(x,m,s,100,seed);$('vae-mc').textContent=`${fmt(mc.value)} ± ${mc.se.toFixed(3)}`;$('vae-seed').textContent=String(seed);
 // Densities over z.
 const d=densities(x,m,s),top=Math.max(0.6,...d.q),y1=Math.ceil(top*5)/5;
 const F=frame(svg,{height:260,x0:-4,x1:4,y0:0,y1,xticks:ticks(-4,4,8),yticks:ticks(0,y1,4),xlabel:'latent z',ylabel:'density'});
 const curve=(ys,style)=>F.g.append(el('path',{d:path(F,d.z.map((z,i)=>[z,ys[i]])),style:'fill:none;'+style}));
 curve(d.prior,'stroke:var(--muted);stroke-width:1.6;stroke-dasharray:6 4');
 curve(d.post,'stroke:var(--violet);stroke-width:2.2');
 curve(d.q,'stroke:var(--mint);stroke-width:2.6');
 // ELBO against σ at the chosen μ, with log p(x) as a ceiling.
 const sg=[];for(let i=0;i<=190;i++){const v=0.1+i*0.01;sg.push([v,elbo(x,m,v)]);}
 const lo=Math.floor(lp-4),hi=Math.ceil(lp+0.5);
 const G=frame(bound,{height:220,x0:0.1,x1:2,y0:lo,y1:hi,xticks:ticks(0,2,4),yticks:ticks(lo,hi,4),xlabel:'encoder σ',ylabel:'ELBO'});
 G.g.append(el('line',{x1:G.px(0.1),x2:G.px(2),y1:G.py(lp),y2:G.py(lp),style:'stroke:var(--muted);stroke-width:1.4','stroke-dasharray':'6 4'}));
 G.g.append(el('path',{d:path(G,sg),style:'fill:none;stroke:var(--mint);stroke-width:2.4'}));
 G.g.append(el('circle',{cx:G.px(s),cy:G.py(elbo(x,m,s)),r:5,style:'fill:var(--warm)'}));
}
for(const r of [xs,mu,sigma,beta])r.addEventListener('input',draw);
$('vae-fit').addEventListener('click',()=>{const e=bestEncoder(+xs.value,+beta.value);mu.value=e.mu;sigma.value=e.sigma;draw();});
$('vae-draws').addEventListener('click',()=>{seed+=1;draw();});
$('vae-reset').addEventListener('click',()=>{xs.value=DEFAULTS.x;mu.value=DEFAULTS.mu;sigma.value=DEFAULTS.sigma;beta.value=DEFAULTS.beta;seed=DEFAULTS.seed;draw();});
onWidthChange(svg,draw);
draw();
