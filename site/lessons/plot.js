// Drawing helpers shared by the lesson figures. Each figure is drawn at its on-screen width (one SVG unit is one CSS
// pixel), so every label renders at 12 px on a phone and on a desktop alike, and is redrawn when the width changes.
// Tick labels are thinned until neighbours keep apart, keeping the tick at zero when there is one. Legends and
// readouts are HTML, outside the SVG. Colours come from the site's CSS variables, so the theme switch applies.
export const NS='http://www.w3.org/2000/svg';
export const FONT=12;
const CHAR=0.62*FONT;

export function el(name,attrs={},text){
 const e=document.createElementNS(NS,name);
 for(const [k,v] of Object.entries(attrs))if(v!==undefined&&v!==null)e.setAttribute(k,String(v));
 if(text!==undefined)e.textContent=text;
 return e;
}
export function clear(svg){for(const n of [...svg.childNodes])if(n.nodeName!=='title'&&n.nodeName!=='desc')n.remove();}
export const minus=s=>String(s).replace(/-/g,'−');

/** The figure's on-screen width in CSS pixels (at least 240). */
export const widthOf=svg=>Math.max(240,Math.floor(svg.parentElement.getBoundingClientRect().width));

/** Calls draw() whenever the figure's width changes. */
export function onWidthChange(svg,draw){
 let last=widthOf(svg);
 new ResizeObserver(()=>{const w=widthOf(svg);if(w!==last){last=w;draw();}}).observe(svg.parentElement);
}

/** Fewest decimals that write every multiple of step exactly. */
export function decimals(step){for(let d=0;d<10;d++){const u=step*10**d;if(Math.abs(u-Math.round(u))<1e-6*Math.max(1,u))return d;}return 10;}
/** About `count` ticks over [a, b] at a step of 1, 2 or 5 × 10^k, as [value, label] pairs. */
export function ticks(a,b,count=5){
 const raw=(b-a)/count,p=10**Math.floor(Math.log10(raw)),m=raw/p,step=(m<1.5?1:m<3.5?2:m<7.5?5:10)*p,d=decimals(step),out=[];
 for(let i=Math.ceil(a/step-1e-9);i*step<=b+1e-9*Math.max(1,Math.abs(b));i++){const v=+(i*step).toFixed(d+4);out.push([v,minus((Math.abs(v)<0.5*10**-d?0:v).toFixed(d))]);}
 return out;
}
const SUP={'-':'⁻','0':'⁰','1':'¹','2':'²','3':'³','4':'⁴','5':'⁵','6':'⁶','7':'⁷','8':'⁸','9':'⁹'};
/** Ticks for a base-10 logarithmic axis over [lo, hi] (values are log10): one per power of ten, labelled 10ᵏ. */
export function powerTicks(lo,hi){const out=[];for(let k=Math.ceil(lo-1e-9);k<=hi+1e-9;k++)out.push([k,'10'+String(k).split('').map(c=>SUP[c]).join('')]);return out;}

/** Keeps every s-th tick (s = 1, 2, 3 …), anchored at zero if present, until neighbours are at least gap px apart. */
export function thin(list,pos,gap){
 if(list.length<2)return list;
 const anchor=Math.max(0,list.findIndex(([v])=>v===0));
 for(let s=1;s<=list.length;s++){
  const kept=list.filter((_,i)=>(i-anchor)%s===0);
  if(kept.every((t,i)=>!i||Math.abs(pos(t[0])-pos(kept[i-1][0]))>=gap(t,kept[i-1])))return kept;
 }
 return [list[anchor]];
}

/** Axes for a plot of [x0, x1] × [y0, y1] in an SVG `height` px tall at the figure's width. Draws the frame, tick
 *  labels and axis titles (the y title sits above the plot, the x title on its own row under the tick labels) and
 *  returns the coordinate maps and a clipped group for the data. */
export function frame(svg,{height=300,x0,x1,y0,y1,xticks,yticks,xlabel='',ylabel=''}){
 const W=widthOf(svg),H=height;clear(svg);
 svg.setAttribute('viewBox',`0 0 ${W} ${H}`);svg.setAttribute('width',W);svg.setAttribute('height',H);
 const yt=yticks??ticks(y0,y1,5),xt=xticks??ticks(x0,x1,Math.max(2,Math.round(W/90)));
 const l=Math.max(40,12+CHAR*Math.max(...yt.map(t=>t[1].length))),r=24,t=ylabel?30:14,b=xlabel?54:34;
 const px=x=>l+(x-x0)/(x1-x0)*(W-l-r),py=y=>t+(y1-y)/(y1-y0)*(H-t-b);
 const axis=el('g',{'aria-hidden':'true'}),stroke='stroke:var(--line)';
 axis.append(el('rect',{x:l,y:t,width:W-l-r,height:H-t-b,style:'fill:none;'+stroke}));
 const text=(x,y,anchor,s)=>el('text',{x,y,'text-anchor':anchor,'font-size':FONT,style:'fill:var(--muted)'},s);
 for(const [v,s] of thin(xt.filter(([v])=>v>=x0-1e-9&&v<=x1+1e-9),px,(a,c)=>CHAR*(a[1].length+c[1].length)/2+10)){
  axis.append(el('line',{x1:px(v),x2:px(v),y1:H-b,y2:H-b+4,style:stroke}));axis.append(text(px(v),H-b+22,"middle",s));
 }
 for(const [v,s] of thin(yt.filter(([v])=>v>=y0-1e-9&&v<=y1+1e-9),py,()=>20)){
  axis.append(el('line',{x1:l-4,x2:l,y1:py(v),y2:py(v),style:stroke}));axis.append(text(l-7,py(v)+4,'end',s));
 }
 if(xlabel)axis.append(text(W-r,H-6,'end',xlabel));
 if(ylabel)axis.append(text(l,14,'start',ylabel));
 svg.append(axis);
 const id=`${svg.id}-clip`,defs=el('defs'),clip=el('clipPath',{id});
 clip.append(el('rect',{x:l,y:t,width:W-l-r,height:H-t-b}));defs.append(clip);svg.append(defs);
 const g=el('g',{'clip-path':`url(#${id})`});svg.append(g);
 return {g,px,py,W,H,l,r,t,b};
}

/** An SVG path through the points [[x, y], …] in data coordinates. */
export const path=(F,pts)=>pts.map(([x,y],i)=>`${i?'L':'M'}${F.px(x).toFixed(1)},${F.py(y).toFixed(1)}`).join('');

/** Sets a range input's <output> to its value with the given formatter. */
export const show=(input,fmt=v=>v)=>{const o=document.querySelector(`output[for="${input.id}"]`);if(o)o.textContent=fmt(input.value);};
