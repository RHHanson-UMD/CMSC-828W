// Enumerative program synthesis from input–output examples in a tiny arithmetic language, and pass@k. Programs are
// expressions E ::= x | 1 | 2 | 3 | (E + E) | (E − E) | (E × E); a program's size is its number of nodes, so sizes
// are odd. The search builds programs bottom-up by size and keeps one program for each distinct vector of outputs on
// the example inputs (observational equivalence): two programs that agree on every example are interchangeable for
// this specification, so only the first, smallest one is extended. It returns the first program, by size, that
// matches every example. Pure, no DOM.

export const LEAVES=['x','1','2','3'];
export const OPS=['+','−','×'];
export const DEFAULTS={examples:'1→3, 2→5, 4→9',maxSize:7};
/** Example sets for the preset buttons. */
export const PRESETS=[
 {label:'2x + 1',examples:'1→3, 2→5, 4→9'},
 {label:'x²',examples:'1→1, 2→4, 3→9'},
 {label:'x² − x',examples:'0→0, 2→2, 3→6, 5→20'},
 {label:'3x − 2',examples:'0→−2, 1→1, 4→10'},
];

// Integer arithmetic; a zero product is written +0, never −0.
const apply=(op,a,b)=>(op==='+'?a+b:op==='−'?a-b:a*b)||0;
const leafValue=(leaf,x)=>leaf==='x'?x:Number(leaf);

/** A program tree: {leaf} or {op, left, right}. */
export function evaluate(p,x){return p.leaf!==undefined?leafValue(p.leaf,x):apply(p.op,evaluate(p.left,x),evaluate(p.right,x));}
export function show(p){return p.leaf!==undefined?p.leaf:`(${show(p.left)} ${p.op} ${show(p.right)})`;}
/** Shown without the outermost brackets. */
export const pretty=p=>{const s=show(p);return p.leaf!==undefined?s:s.slice(1,-1);};
export function size(p){return p.leaf!==undefined?1:1+size(p.left)+size(p.right);}

/** Catalan numbers, for counting programs. */
function catalan(m){let c=1;for(let i=0;i<m;i++)c=c*2*(2*i+1)/(i+2);return Math.round(c);}
/** Number of distinct programs of size s (odd): Catalan((s−1)/2) tree shapes × 3^ops × 4^leaves. */
export function countAll(s){
 if(s<1||s%2===0)return 0;
 const m=(s-1)/2;return catalan(m)*OPS.length**m*LEAVES.length**(m+1);
}

/** Parses "1→3, 2→5" (also "->", ":" or "=" as the arrow, ";" between pairs, and any minus sign) into [[x, y], …]
 *  of integers. Returns {pairs} or {error}. */
export function parseExamples(text){
 const clean=String(text).replace(/[−‒-―﹣－]/g,'-').replace(/→|->|=>|=|:/g,'>');
 const parts=clean.split(/[,;\n]+/).map(s=>s.trim()).filter(Boolean),pairs=[];
 if(!parts.length)return {error:'Enter at least one example, such as 1→3.'};
 for(const part of parts){
  const m=part.match(/^([+-]?\d+)\s*>\s*([+-]?\d+)$/);
  if(!m)return {error:`Could not read "${part}". Write each example as input→output, with whole numbers.`};
  const x=Number(m[1]),y=Number(m[2]);
  if(Math.abs(x)>20||Math.abs(y)>10000)return {error:'Keep inputs between −20 and 20 and outputs between −10000 and 10000.'};
  if(pairs.some(([a,b])=>a===x&&b!==y))return {error:`The input ${x} has two different outputs.`};
  if(!pairs.some(([a])=>a===x))pairs.push([x,y]);
 }
 return {pairs};
}

/** Bottom-up search with observational-equivalence pruning, up to maxSize. Returns the first matching program (or
 *  null) and, for each size, how many programs exist, how many were built from kept programs, and how many were kept. */
export function search(pairs,maxSize=DEFAULTS.maxSize){
 const xs=pairs.map(p=>p[0]),target=pairs.map(p=>p[1]).join(',');
 const seen=new Set(),bySize=new Map(),stats=[];
 let found=null;
 const consider=(p,vals,level)=>{
  level.built++;
  const key=vals.join(',');
  if(seen.has(key))return;
  seen.add(key);level.kept.push({p,vals});
  if(!found&&key===target)found=p;
 };
 for(let s=1;s<=maxSize;s+=2){
  const level={size:s,all:countAll(s),built:0,kept:[]};
  if(s===1)for(const leaf of LEAVES)consider({leaf},xs.map(x=>leafValue(leaf,x)),level);
  else build: for(let a=1;a<=s-2;a+=2){
   const b=s-1-a;
   for(const op of OPS)for(const L of bySize.get(a))for(const R of bySize.get(b)){
    consider({op,left:L.p,right:R.p},L.vals.map((v,i)=>apply(op,v,R.vals[i])),level);
    if(found)break build;
   }
  }
  bySize.set(s,level.kept);
  stats.push({size:s,all:level.all,built:level.built,kept:level.kept.length});
  if(found)break;
 }
 return {program:found,size:found?size(found):null,stats,
  totalBuilt:stats.reduce((t,r)=>t+r.built,0),totalAll:stats.reduce((t,r)=>t+r.all,0)};
}

/** Chance that at least one of k independent samples is correct, each correct with probability p. */
export const passAtK=(p,k)=>1-(1-p)**k;

/** The unbiased estimate of pass@k from n samples of which c are correct: 1 − C(n−c, k)/C(n, k), as a product. */
export function passAtKEstimate(n,c,k){
 if(n-c<k)return 1;
 let ratio=1;for(let i=n-c+1;i<=n;i++)ratio*=1-k/i;
 return 1-ratio;
}

/** Everything the figure shows. */
export function figure({examples=DEFAULTS.examples,maxSize=DEFAULTS.maxSize}={}){
 const parsed=parseExamples(examples);
 if(parsed.error)return {error:parsed.error,maxSize};
 return {pairs:parsed.pairs,maxSize,...search(parsed.pairs,maxSize)};
}
