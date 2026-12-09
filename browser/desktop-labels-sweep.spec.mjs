// Desktop, for every page with SVG figures: at 1280 x 900, in the default state, for every option of every <select>
// in <main> (the others at their defaults), for every preset button, and at the end of each stepper (its Final /
// Run all style button), no two visible SVG text labels in the same figure overlap, and every visible SVG label
// renders at 10 px or more (font size times the SVG's on-screen scale, and its box height), except in a figure on
// SHRINK_TO_FIT below. The page list comes from the
// files under site/ at test time, so a new page with a figure is covered without editing this file. A page has
// figures when its HTML (link tags aside) or a local script it loads (comments aside) mentions SVG.
import {test,expect} from '@playwright/test';
import {readFileSync,readdirSync,existsSync} from 'node:fs';
import {join,dirname,relative,resolve,sep} from 'node:path';
import {fileURLToPath} from 'node:url';

const TOL=0,MIN=10;
// Figures that must scale down to fit their column at 1280 px, where 10 px is not reachable without breaking the
// layout. Key: 'page figure' (the figure as named in failure messages). Each entry gives its reason and rendered size.
const SHRINK_TO_FIT={
 // None: every figure reaches 10 px at 1280 px.
};
const ROOT=fileURLToPath(new URL('../site/',import.meta.url));
const posix=p=>p.split(sep).join('/');

const htmlFiles=dir=>readdirSync(dir,{withFileTypes:true}).flatMap(e=>e.isDirectory()?htmlFiles(join(dir,e.name)):e.name.endsWith('.html')?[join(dir,e.name)]:[]);
const LOCAL=/(?:<script\b[^>]*\bsrc=["']([^"']+)["']|\bimport\s*(?:[\w${},\s*]+\s*from\s*)?["']([^"']+\.m?js)["'])/g;
// The page's own code: the HTML and the local scripts it loads, following imports. Shared site assets are not the page's own.
const ownSources=(file,seen=new Set())=>{
 if(seen.has(file)||!existsSync(file))return [];
 seen.add(file);
 const text=readFileSync(file,'utf8');
 // Link tags (the favicon) and code comments are not drawing code.
 const out=[file.endsWith('.html')?text.replace(/<link\b[^>]*>/gi,''):text.replace(/\/\*[\s\S]*?\*\//g,'').replace(/^\s*\/\/.*$/gm,'')];
 for(const m of text.matchAll(LOCAL)){
  const ref=m[1]??m[2];
  if(/^[a-z]+:|^\/\//i.test(ref))continue;
  const path=resolve(dirname(file),ref.split(/[?#]/)[0]);
  if(posix(relative(ROOT,path)).startsWith('assets/'))continue;
  out.push(...ownSources(path,seen));
 }
 return out;
};
const drawsSvg=file=>ownSources(file).some(t=>/<svg\b|createElementNS|\bsvg\b/i.test(t));
const PAGES=htmlFiles(ROOT).map(f=>posix(relative(ROOT,f))).sort().filter(p=>drawsSvg(join(ROOT,p)));

// Buttons that take a widget to its final state, and preset buttons.
const FINAL=/^(final|show final state|run all)$/i;

test('the desktop sweep finds pages with figures',()=>{
 expect(PAGES.length).toBeGreaterThan(0);
});

// Waits for the redraw after a change. Actions set values and dispatch clicks in the page, as a user's change would,
// so a sticky header or an actionability wait cannot stall them.
const settle=async page=>{await page.waitForLoadState('networkidle',{timeout:10_000}).catch(()=>{});await page.waitForTimeout(200);};
const within=(p,ms,what)=>Promise.race([p,new Promise((_,no)=>setTimeout(()=>no(new Error(`${what} took over ${ms/1000} s`)),ms))]);
const press=(page,i)=>page.locator('main button').nth(i).evaluate(b=>b.click(),null,{timeout:5_000});

const measure=page=>page.evaluate(({TOL,MIN})=>{
 const shown=e=>{for(let n=e;n&&n.nodeType===1;n=n.parentElement){const s=getComputedStyle(n);if(s.display==='none'||s.visibility==='hidden'||parseFloat(s.opacity)===0)return false;}return e.getClientRects().length>0;};
 const name=svg=>svg.id?`#${svg.id}`:`svg[${[...document.querySelectorAll('svg')].indexOf(svg)}]`;
 let min=Infinity;
 const figs=[...document.querySelectorAll('main svg')].filter(shown).map(svg=>{
  const labels=[...svg.querySelectorAll('text')].filter(t=>t.textContent.trim()&&shown(t)).map(t=>{
   const m=t.getScreenCTM(),scale=m?Math.hypot(m.a,m.b):1,r=t.getBoundingClientRect();
   return {text:t.textContent.trim().slice(0,24),size:parseFloat(getComputedStyle(t).fontSize)*scale,h:r.height,r:{l:r.left,t:r.top,rt:r.right,b:r.bottom}};
  });
  for(const l of labels)min=Math.min(min,l.size,l.h);
  const small=labels.filter(l=>l.size<MIN-0.05||l.h<MIN-0.05).map(l=>`"${l.text}" ${Math.min(l.size,l.h).toFixed(1)} px`);
  const overlaps=[];
  for(let i=0;i<labels.length;i++)for(let j=i+1;j<labels.length;j++){const a=labels[i].r,b=labels[j].r;
   if(a.l<b.rt-TOL&&b.l<a.rt-TOL&&a.t<b.b-TOL&&b.t<a.b-TOL)overlaps.push(`"${labels[i].text}" × "${labels[j].text}"`);}
  return {fig:name(svg),small,overlaps};
 });
 return {figs,min};
},{TOL,MIN});

// Every state of a page: [description, async action run after a fresh load].
const states=async page=>{
 const selects=await page.locator('main select').evaluateAll(ss=>ss.map((s,i)=>({i,id:s.id||`select[${i}]`,usable:!s.disabled&&s.getClientRects().length>0,
  options:[...s.options].filter(o=>!o.disabled).map(o=>({value:o.value,label:o.textContent.trim().slice(0,30)})),value:s.value})));
 const presets=await page.locator('main button').evaluateAll(bs=>bs.map((b,i)=>({i,label:b.textContent.trim().slice(0,30),
  preset:b.hasAttribute('data-preset')||!!b.closest('.preset, .presets')||b.classList.contains('preset')||[...(b.closest('fieldset')?.querySelectorAll(':scope > legend')??[])].some(l=>/preset/i.test(l.textContent))})).filter(b=>b.preset));
 const out=[['default',async()=>{}]];
 for(const s of selects.filter(s=>s.usable))for(const o of s.options.filter(o=>o.value!==s.value))
  out.push([`select #${s.id} = "${o.label}"`,()=>page.locator('main select').nth(s.i).evaluate((el,v)=>{el.value=v;el.dispatchEvent(new Event('input',{bubbles:true}));el.dispatchEvent(new Event('change',{bubbles:true}));},o.value,{timeout:5_000})]);
 for(const b of presets)out.push([`preset "${b.label}"`,()=>press(page,b.i)]);
 return out;
};

// Problems are grouped by figure and label (or label pair), each with the number of states it occurs in and the first such state.
const sweep=async(page,file)=>{
 const problems=new Map();let count=0,min=Infinity;
 const add=(key,state)=>{if(!problems.has(key))problems.set(key,[]);problems.get(key).push(state);};
 const check=async state=>{
  const r=await within(measure(page),20_000,'measuring');count++;min=Math.min(min,r.min);
  for(const f of r.figs){
   for(const o of f.overlaps)add(`${f.fig} overlapping labels ${o}`,state);
   if(!(`${file} ${f.fig}` in SHRINK_TO_FIT))for(const l of f.small)add(`${f.fig} label ${l} (below ${MIN} px)`,state);
  }
 };
 await page.setViewportSize({width:1280,height:900});
 await page.goto(file,{timeout:15_000});await settle(page);
 const t0=Date.now();
 for(const [state,act] of await states(page)){
  if(Date.now()-t0>240_000){add('sweep stopped: time budget used up',state);break;}
  try{
   await page.goto(file,{timeout:15_000});await settle(page);
   await act();await settle(page);
   await check(state);
   const finals=await page.locator('main button').evaluateAll((bs,src)=>bs.map((b,i)=>({i,label:b.textContent.trim(),ok:!b.disabled&&b.getClientRects().length>0})).filter(b=>b.ok&&new RegExp(src,'i').test(b.label)),FINAL.source);
   for(const b of finals){await press(page,b.i);await settle(page);await check(`${state}, after "${b.label}"`);}
  }catch(e){add(`could not measure: ${String(e.message).split('\n')[0].slice(0,120)}`,state);}
 }
 const lines=[...problems].sort((a,b)=>(b[0].includes('overlapping')-a[0].includes('overlapping'))||a[0].localeCompare(b[0]))
  .map(([k,st])=>`${k}; in ${st.length} state(s), first [${st[0]}]`);
 return {problems:lines,count,min};
};

for(const file of PAGES){
 test(`${file} at 1280 px: no two SVG labels overlap and labels are at least ${MIN} px, in every state`,async({page})=>{
  test.setTimeout(300_000);
  const {problems,count,min}=await sweep(page,file);
  expect(problems.slice(0,60),`${file}: ${problems.length} problem(s) over ${count} measured states at 1280 px; smallest label ${min===Infinity?'none':min.toFixed(1)+' px'}`).toEqual([]);
 });
}

