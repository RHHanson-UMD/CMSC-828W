import path from 'node:path';
import {courseNavigation} from '../site/assets/course-sequence.js';
import {coursePlan,outlineHref,topicHref} from './lib/plan.mjs';
import {escape as e} from './lib/material.mjs';
import {attrs} from '../test/lib/html.mjs';
export function managed(text,name,body){
 const start=`<!-- ${name} -->`,end=`<!-- /${name} -->`;
 const a=text.indexOf(start),b=text.indexOf(end);
 if(a<0||b<a||text.indexOf(start,a+start.length)>=0||text.indexOf(end,b+end.length)>=0)throw Error(`Invalid ${name} markers`);
 return text.slice(0,a)+start+'\n'+body+'\n'+end+text.slice(b+end.length);
}
export function relativeHref(page,target){
 const [file,fragment]=target.split('#');
 const relative=path.posix.relative(path.posix.dirname(page),file)||path.posix.basename(file);
 return (relative.startsWith('.')?relative:'./'+relative)+(fragment?'#'+fragment:'');
}
export function header(page,config=courseNavigation){
 const item=x=>`<a href="${e(relativeHref(page,x.href))}"${page===x.href.split('#')[0]?' aria-current="page"':''}>${e(x.label)}</a>`;
 return `<header class="site-header"><div class="container nav-row"><div class="brand"><a class="brand-mark" href="https://rhhanson-umd.github.io/" aria-label="RHH. Learning Lab home: all courses">RHH<span>.</span></a><a class="brand-label" href="${e(relativeHref(page,'index.html'))}"><strong>${e(config.brand.split(' / ')[0])}</strong><small>Learning Lab · RHHanson / UMD</small></a></div><nav class="site-nav" aria-label="Primary">${config.primary.map(item).join('')}<a href="https://rhhanson-umd.github.io/">All courses</a></nav><div class="nav-actions"><button class="theme-button" id="theme-toggle" type="button" aria-label="Toggle theme" title="Toggle theme">&#9790;</button><a class="nav-github" href="${e(config.source)}" target="_blank" rel="noopener noreferrer">Source ↗</a></div></div></header>\n<nav class="study-tools container" aria-label="Study tools">${config.tools.map(item).join('')}</nav>`;
}
/** Study guide: every topic in plan order. A lesson topic links its lesson, practice, reference entry and mastery
 *  checks; an outline topic links only what exists for it, its outline page and reference entry. */
export function topicGuide(plan=coursePlan){
 const links=t=>t.status==='lesson'
  ?`<a href="./${e(topicHref(t))}">Lesson</a> · <a href="./review.html${t.review?'#'+e(t.review):''}">Practice</a> · <a href="./reference.html#${e(t.id)}">Reference</a> · <a href="./mastery.html#${e(t.mastery??t.id)}">Mastery</a>`
  :`<a href="./${e(outlineHref(t.id))}">Outline</a> · <a href="./reference.html#${e(t.id)}">Reference</a>`;
 return plan.parts.map(p=>`<section aria-labelledby="guide-${p.id}"><h2 id="guide-${p.id}">${e(p.title)}</h2><ul class="guide-topics">`+p.topics.map(t=>`<li data-topic="${e(t.id)}"><h3>${e(t.title)}</h3><div>${links(t)}</div></li>`).join('')+'</ul></section>').join('\n');
}
/** Problems with a page's "On this page" row: it must follow the study-tools bar in a bare .container and hold at least 2 links. */
export function onPageProblems(text,name='page'){
 const rows=[...text.matchAll(/<nav class="on-this-page"/g)];if(!rows.length)return [];
 const problems=[];if(rows.length>1)problems.push(name+': more than one on-this-page row');
 if(name==='index.html')problems.push(name+': the index has no on-this-page row');
 const block=text.match(/<\/nav>\n<!-- \/site-nav -->\n<!-- on-this-page --><div class="container"><nav class="on-this-page" aria-label="On this page">([\s\S]*?)<\/nav><\/div><!-- \/on-this-page -->/);
 if(!block)problems.push(name+': row is not a direct child of the header-aligned .container after the study tools');
 else if([...block[1].matchAll(/<a\b/g)].length<2)problems.push(name+': row has fewer than 2 links');
 return problems;
}
export function navigationOutput(files,config=courseNavigation){
 const output=new Map();
 for(const [name,original] of files){
  if(!name.endsWith('.html'))continue;
  let text=original;
  if(!text.includes('<!-- site-nav -->')){
   if(!/<header\b[^>]*class="site-header"[\s\S]*?<\/header>/.test(text))throw Error(`${name}: missing site header`);
   text=text.replace(/<header\b[^>]*class="site-header"[\s\S]*?<\/header>/,'<!-- site-nav -->\n<!-- /site-nav -->');
  }
  text=managed(text,'site-nav',header(name,config));
  if(name!=='index.html'&&name!=='search.html'){
   let main=text.match(/<main\b[^>]*>([\s\S]*?)<\/main>/)?.[1]||'';
   main=main.replace(/<!-- on-this-page -->[\s\S]*?<!-- \/on-this-page -->/,'');
   const links=[];
   for(const m of main.matchAll(/<(section|h[23])\b([^>]*)>/g)){
    const a=attrs(m[2]);const rest=main.slice(m.index+m[0].length);
    const label=(m[1]==='section'?rest.match(/^\s*<h[23][^>]*>([\s\S]*?)<\/h[23]>/)?.[1]:rest.match(/^([\s\S]*?)<\/h[23]>/)?.[1]||'')?.replace(/<[^>]*>/g,'').trim();
    if(a.id&&label&&!links.some(l=>l.id===a.id))links.push({id:a.id,label});
   }
   // The row sits right after the study-tools bar, in its own .container, so it lines up
   // with the brand at every width; it is written only when the page has 2 or more sections.
   text=text.replace(/\n?<!-- on-this-page -->[\s\S]*?<!-- \/on-this-page -->/,'');
   if(links.length>=2){
    const row='<div class="container"><nav class="on-this-page" aria-label="On this page">'+links.map(l=>`<a href="#${e(l.id)}">${e(l.label)}</a>`).join('')+'</nav></div>';
    text=text.replace('<!-- /site-nav -->',()=>'<!-- /site-nav -->\n<!-- on-this-page -->'+row+'<!-- /on-this-page -->');
   }
  }
  const problems=onPageProblems(text,name);if(problems.length)throw Error(problems.join('\n'));
  output.set(name,text);
 }
 return output;
}
