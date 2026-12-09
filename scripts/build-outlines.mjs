// Outline pages and reference-sheet entries generated from content/course-plan.json. Run through
// scripts/build-sequence.mjs, which also refreshes every other generated block.
import fs from 'node:fs';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import {escape as e,replaceBlock} from './lib/material.mjs';
import {GENERATED_MARKER,OUTLINE_DIR,outlineHref,pageOf,planTopics} from './lib/plan.mjs';
const template=name=>fs.readFileSync(fileURLToPath(new URL(`./templates/${name}`,import.meta.url)),'utf8');
const fill=(text,values)=>text.replace(/\{\{(\w+)\}\}/g,(_,k)=>{if(!(k in values))throw Error(`template value ${k} missing`);return values[k];});

const registryOf=sources=>new Map(sources.sources.map(s=>[s.url,s]));
const textbookLine=(plan,t)=>{
 if(!t.textbook)return '';
 const book=plan.textbooks.find(b=>b.id===t.textbook.id);
 return `<p class="source-citation">Textbook: ${e(book.short??book.citation)}, section ${e(t.textbook.section)}.</p>`;
};

/** Outline pages to write (text) or remove (null). An outline topic gets a page from scripts/templates/outline.html; a
 *  lesson topic whose generated outline page exists gets a redirect stub to its first lesson page; a generated page
 *  for a topic no longer in the plan is removed. Files without GENERATED_MARKER are never rewritten or removed. */
export function outlineOutput(files,plan,sources){
 const registry=registryOf(sources),output=new Map(),topics=planTopics(plan),names=new Set();
 for(const t of topics){
  const name=outlineHref(t.id),existing=files.get(name);names.add(name);
  if(existing!==undefined&&!existing.includes(GENERATED_MARKER)){
   if(t.status==='outline')throw Error(`site/${name} exists without the generated-file marker; rename it or remove it before the outline can be generated`);
   continue;
  }
  if(t.status==='outline'){
   const items=t.sources.map(url=>{const s=registry.get(url);if(!s)throw Error(`topic ${t.id}: unregistered source ${url}`);
    return `<li><a data-open-source href="${e(s.url)}">${e(s.title)}</a> · Licence: ${e(s.license)}</li>`;}).join('');
   output.set(name,fill(template('outline.html'),{marker:GENERATED_MARKER,title:e(t.title),summary:e(t.summary),textbook:textbookLine(plan,t),sources:items}));
  }else if(existing!==undefined){
   const first=pageOf(t,t.pages[0]),target=path.posix.relative(OUTLINE_DIR,first.href);
   output.set(name,fill(template('redirect.html'),{marker:GENERATED_MARKER,title:e(t.title),target:e(target),targetTitle:e(first.title)}));
  }
 }
 for(const [name,text] of files)if(name.startsWith(OUTLINE_DIR+'/')&&name.endsWith('.html')&&!names.has(name)&&text.includes(GENERATED_MARKER))output.set(name,null);
 return output;
}

/** The element span of the <section> whose opening tag has id="id", matching nested sections. */
function findSection(text,id){
 const open=new RegExp(`<section\\b[^>]*\\sid="${id}"[^>]*>`).exec(text);if(!open)return null;
 const tags=/<section\b[^>]*>|<\/section>/g;tags.lastIndex=open.index+open[0].length;let depth=1,m;
 while((m=tags.exec(text))){depth+=m[0].startsWith('</')?-1:1;if(!depth)return {start:open.index,end:m.index+m[0].length};}
 throw Error(`reference.html: section ${id} is not closed`);
}

/** The reference sheet between its two <!-- reference-sheet --> markers: one section per part, one entry per topic in
 *  plan order. A lesson topic keeps its hand-written entry (a <section id="topic-id">); an outline topic, or a lesson
 *  topic without one, gets a generated entry (summary and sources, marked data-outline). Content that is not a topic
 *  entry or a part heading makes the build fail rather than disappear. */
export function referenceOutput(files,plan,sources){
 const page=files.get('reference.html'),marker='<!-- reference-sheet -->';
 if(page.split(marker).length!==3)throw Error('reference.html: expected exactly two reference-sheet markers');
 let rest=page.split(marker)[1];const written=new Map(),registry=registryOf(sources);
 for(const t of planTopics(plan)){
  const span=findSection(rest,t.id);if(!span)continue;
  const entry=rest.slice(span.start,span.end);rest=rest.slice(0,span.start)+rest.slice(span.end);
  if(!/^<section\b[^>]*\bdata-outline\b/.test(entry))written.set(t.id,entry);
 }
 const leftover=rest.replace(/<section\b[^>]*>\s*<h2\b[^>]*>[\s\S]*?<\/h2>/g,'').replace(/<\/section>/g,'').trim();
 if(leftover)throw Error('reference.html: content outside a plan topic entry would be lost: '+leftover.slice(0,120));
 const generated=t=>{
  const links=t.sources.map(url=>`<a data-open-source href="${e(url)}">${e(registry.get(url).title)}</a>`).join('; ');
  return `<section id="${e(t.id)}" data-outline><h3>${e(t.title)}</h3><p>${t.status==='outline'?'<span class="topic-status">Outline</span> ':''}${e(t.summary)}</p>${textbookLine(plan,t)}<p class="source-citation">Open source: ${links}.</p></section>`;
 };
 const body=plan.parts.map(p=>`<section id="part-${e(p.id)}"><h2>${e(p.title)}</h2>`+p.topics.map(t=>{
  if(t.status==='outline'&&written.has(t.id))throw Error(`reference.html: ${t.id} is an outline topic but has a hand-written entry; mark it as a lesson or move the entry`);
  return written.get(t.id)??generated(t);
 }).join('')+'</section>').join('\n');
 return new Map([['reference.html',replaceBlock(page,'reference-sheet',body)]]);
}
