// Controller for the value-iteration figure. The gridworld, the Bellman backup and the greedy policy live in
// deep-rl-model.mjs.
import {model,sweepsUntil,LAYOUT,ACTIONS,DEFAULTS as M} from './deep-rl-model.mjs';
import {el,clear,widthOf,onWidthChange,show,minus,FONT} from './plot.js';

const $=id=>document.getElementById(id),svg=$('rl-plot'),gamma=$('rl-gamma');
const DEFAULTS={gamma:M.gamma,k:0},MAXK=2000;
let k=DEFAULTS.k;
const fmt=v=>v===null?'—':v<1e-4?v.toExponential(1):v.toFixed(4);

function draw(){
 show(gamma,v=>(+v).toFixed(2));
 const r=model({gamma:+gamma.value,k}),g=r.g;
 $('rl-k').textContent=String(k);$('rl-change').textContent=fmt(r.change);$('rl-bound').textContent=fmt(r.bound);
 $('rl-error').textContent=fmt(r.error);$('rl-start').textContent=minus(r.startValue.toFixed(3));
 clear(svg);
 const W=widthOf(svg),rows=LAYOUT.length,cols=LAYOUT[0].length,cell=Math.min(76,Math.floor((W-4)/cols)),x0=Math.floor((W-cell*cols)/2),H=cell*rows+4;
 svg.setAttribute('viewBox',`0 0 ${W} ${H}`);svg.setAttribute('width',W);svg.setAttribute('height',H);
 const grp=el('g',{'aria-hidden':'true'}),text=(x,y,s,style='fill:var(--ink)')=>el('text',{x,y,'text-anchor':'middle','font-size':FONT,style},s);
 LAYOUT.forEach((row,ri)=>[...row].forEach((ch,ci)=>{
  const x=x0+ci*cell,y=2+ri*cell,cx=x+cell/2;
  if(ch==='#'){grp.append(el('rect',{x:x+1,y:y+1,width:cell-2,height:cell-2,rx:4,style:'fill:var(--line)'}));return;}
  const s=g.index.get(`${ri},${ci}`),cellInfo=g.cells[s],v=r.V[s];
  const tone=cellInfo.ch==='G'?'var(--mint)':cellInfo.ch==='T'?'var(--warm)':v>=0?'var(--mint)':'var(--warm)';
  const shade=cellInfo.terminal?0.45:Math.min(0.4,Math.abs(v)*0.4);
  grp.append(el('rect',{x:x+1,y:y+1,width:cell-2,height:cell-2,rx:4,style:`fill:${tone};fill-opacity:${shade.toFixed(3)};stroke:${cellInfo.ch==='S'?'var(--violet)':'var(--line)'};stroke-width:${cellInfo.ch==='S'?2.5:1}`}));
  if(cellInfo.terminal){
   grp.append(text(cx,y+cell/2-3,cellInfo.ch==='G'?'goal':'trap'));
   grp.append(text(cx,y+cell/2+13,cellInfo.ch==='G'?'+1':'−1'));
   return;
  }
  grp.append(text(cx,y+18,minus(v.toFixed(2))));
  if(r.policy){
   const [dr,dc]=ACTIONS[r.policy[s]],cy=y+cell*0.64,len=cell*0.2;
   const ex=cx+dc*len,ey=cy+dr*len,sx=cx-dc*len,sy=cy-dr*len,hx=-dc*6,hy=-dr*6,px=dr*4.5,py=-dc*4.5;
   grp.append(el('path',{d:`M${sx},${sy}L${ex},${ey}M${ex+hx+px},${ey+hy+py}L${ex},${ey}L${ex+hx-px},${ey+hy-py}`,style:'fill:none;stroke:var(--violet);stroke-width:2;stroke-linecap:round;stroke-linejoin:round'}));
  }
 }));
 svg.append(grp);
 $('rl-step').disabled=k>=MAXK;
}
gamma.addEventListener('input',draw);
$('rl-step').addEventListener('click',()=>{k=Math.min(MAXK,k+1);draw();});
$('rl-run').addEventListener('click',()=>{k=Math.max(k,sweepsUntil(+gamma.value,1e-6,MAXK));draw();});
$('rl-reset').addEventListener('click',()=>{gamma.value=DEFAULTS.gamma;k=DEFAULTS.k;draw();});
onWidthChange(svg,draw);
draw();
