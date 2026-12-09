// Controller for the attention heatmap. The toy sequence and the attention weights come from sequence-models-model.mjs.
import {model,MATCH,DEFAULTS as M} from './sequence-models-model.mjs';
import {el,clear,widthOf,onWidthChange,show,FONT} from './plot.js';

const $=id=>document.getElementById(id),svg=$('seq-plot'),dk=$('seq-dk'),a=$('seq-a');
const DEFAULTS={dk:Math.log2(M.dk),a:M.a,seed:M.seed};
const SUB='₀₁₂₃₄₅₆₇₈₉',sub=i=>String(i).split('').map(c=>SUB[+c]).join('');
let seed=DEFAULTS.seed;

function draw(){
 show(dk,v=>String(2**v));show(a,v=>(+v).toFixed(2));
 const r=model({dk:2**+dk.value,a:+a.value,seed}),n=r.n;
 $('seq-c').textContent=r.c<0.01?r.c.toExponential(2):r.c.toFixed(4);
 $('seq-sd').textContent=r.scoreSd.toFixed(2);$('seq-max').textContent=r.maxWeight.toFixed(3);
 $('seq-ent').textContent=`${r.meanEntropy.toFixed(3)} (uniform: ${Math.log(n).toFixed(3)})`;$('seq-seed').textContent=String(seed);
 // The heatmap: row i is query i, column j is key j; the shade and the number are the weight. Outlined cells are the
 // key each query was built to lean toward.
 clear(svg);
 const W=widthOf(svg),left=34,top=40,cell=Math.min(64,Math.floor((W-left-8)/n)),H=top+n*cell+8;
 svg.setAttribute('viewBox',`0 0 ${W} ${H}`);svg.setAttribute('width',W);svg.setAttribute('height',H);
 const g=el('g',{'aria-hidden':'true'}),text=(x,y,s,anchor='middle',style='fill:var(--muted)')=>el('text',{x,y,'text-anchor':anchor,'font-size':FONT,style},s);
 g.append(text(left,14,'keys →','start'));
 for(let j=0;j<n;j++)g.append(text(left+(j+0.5)*cell,top-8,'k'+sub(j+1)));
 for(let i=0;i<n;i++){
  g.append(text(left-6,top+(i+0.5)*cell+4,'q'+sub(i+1),'end'));
  for(let j=0;j<n;j++){
   const w=r.weights[i][j],x=left+j*cell,y=top+i*cell;
   g.append(el('rect',{x:x+1,y:y+1,width:cell-2,height:cell-2,rx:3,style:`fill:var(--mint);fill-opacity:${(0.06+0.6*w).toFixed(3)}`}));
   if(MATCH[i]===j)g.append(el('rect',{x:x+2,y:y+2,width:cell-4,height:cell-4,rx:3,style:'fill:none;stroke:var(--warm);stroke-width:2'}));
   g.append(text(x+cell/2,y+cell/2+4,w.toFixed(2),'middle','fill:var(--ink)'));
  }
 }
 svg.append(g);
}
for(const input of [dk,a])input.addEventListener('input',draw);
$('seq-new').addEventListener('click',()=>{seed+=1;draw();});
$('seq-reset').addEventListener('click',()=>{dk.value=DEFAULTS.dk;a.value=DEFAULTS.a;seed=DEFAULTS.seed;draw();});
onWidthChange(svg,draw);
draw();
