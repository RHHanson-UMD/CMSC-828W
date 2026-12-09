import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import {GENERATED_MARKER,loadPlan,loadSources,outlineHref,planTopics,validatePlan} from '../scripts/lib/plan.mjs';
import {buildSequence} from '../scripts/build-sequence.mjs';
import {escape} from '../scripts/lib/material.mjs';
import {outlineWording} from './lib/no-dates.mjs';
import {readSite} from './lib/pages.mjs';
const root=fileURLToPath(new URL('../',import.meta.url));
const plan=loadPlan(root),sources=loadSources(root),files=readSite(path.join(root,'site'));
// Generator and schema behaviour is tested on a frozen copy of the course-template starter (test/fixtures/starter),
// so these tests do not depend on this course's own plan.
const starter=path.join(root,'test/fixtures/starter');
const starterPlan=loadPlan(starter),starterSources=loadSources(starter),starterFiles=readSite(path.join(starter,'site'));
const SOURCE=starterSources.sources[0].url;
const strings=value=>typeof value==='string'?[value]:Array.isArray(value)?value.flatMap(strings):value&&typeof value==='object'?Object.values(value).flatMap(strings):[];
const isRedirect=text=>/http-equiv="refresh"/i.test(text);

test('the committed plan passes the schema with existing lesson pages and registered sources',()=>{
 validatePlan(plan,{files,sources});
 const pages=planTopics(plan).filter(t=>t.status==='lesson').flatMap(t=>t.pages.map(p=>typeof p==='string'?p:p.href));
 assert.equal(new Set(pages).size,pages.length,'each lesson page belongs to exactly one topic');
});

test('schema rejects unsafe, duplicate, empty, unknown and unregistered entries',()=>{
 const base=()=>structuredClone(starterPlan),topics=p=>p.parts[0].topics,outline=p=>topics(p).find(t=>t.status==='outline'),lesson=p=>topics(p).find(t=>t.status==='lesson');
 const cases={
  'unsafe topic id':p=>{topics(p)[0].id='Bad Id';},
  'duplicate topic id':p=>{topics(p)[1].id=topics(p)[0].id;},
  'duplicate part id':p=>{p.parts.push(structuredClone(p.parts[0]));for(const t of p.parts[1].topics)t.id+='-copy';},
  'no parts':p=>{p.parts=[];},
  'empty part':p=>{p.parts.push({id:'empty',title:'Empty',topics:[]});},
  'unknown status':p=>{topics(p)[0].status='draft';},
  'missing summary':p=>{delete topics(p)[0].summary;},
  'unknown key':p=>{topics(p)[0].week='3';},
  'no sources':p=>{topics(p)[0].sources=[];},
  'unregistered source':p=>{topics(p)[0].sources=['https://open.example/unregistered'];},
  'unknown textbook':p=>{topics(p)[0].textbook={id:'missing',section:'1.2'};},
  'textbook without section':p=>{p.textbooks=[{id:'main',citation:'Author, Title (2009).'}];topics(p)[0].textbook={id:'main',section:''};},
  'missing lesson page':p=>{lesson(p).pages=['missing.html'];},
  'lesson without pages':p=>{lesson(p).pages=[];},
  'page in two topics':p=>{topics(p)[1].pages=[...topics(p)[0].pages];},
  'lesson page in the outline folder':p=>{lesson(p).pages=['topics/x.html'];},
  'outline with pages':p=>{outline(p).pages=['practice.html'];},
  'outline with mastery':p=>{outline(p).mastery='x';},
  'unsafe mastery id':p=>{lesson(p).mastery='Bad id';},
 };
 for(const [name,change] of Object.entries(cases)){const p=base();change(p);assert.throws(()=>validatePlan(p,{files:starterFiles,sources:starterSources}),/course-plan/,name);}
 const ok=base();ok.textbooks=[{id:'main',citation:'Author, A Title, 2nd ed. Publisher (2009).',short:'Author'}];lesson(ok).textbook={id:'main',section:'1.2'};lesson(ok).review='practice-title';lesson(ok).mastery='equally-likely-outcomes';
 assert.doesNotThrow(()=>validatePlan(ok,{files:starterFiles,sources:starterSources}));
});

test('plan text and every outline page have no dates, numbering or schedule wording',()=>{
 for(const value of strings(plan))assert.deepEqual(outlineWording(`<p>${escape(value)}</p>`),[],value);
 const outlines=[...files].filter(([name,text])=>name.startsWith('topics/')&&name.endsWith('.html')&&!isRedirect(text));
 // One outline page for each outline topic; when every topic is a lesson, every topic page is a redirect stub.
 assert.equal(outlines.length,planTopics(plan).filter(t=>t.status==='outline').length);
 for(const [name,text] of outlines){assert.ok(text.includes(GENERATED_MARKER),name);assert.deepEqual(outlineWording(text),[],name);}
 for(const phrase of ['Planned','Coming soon','Not yet covered','Pending','Upcoming','TBD','To be added','Week 3','next week','later in the semester','the syllabus','Lecture 3','Sep 3'])
  for(const source of [`<p>${phrase}</p>`,`<title>${phrase}</title>`,`<a aria-label="${phrase}">x</a>`])assert.ok(outlineWording(source).length,source);
 assert.deepEqual(outlineWording('<p>Outline</p><p>Lesson</p><p>Author, Title (2009), section 3.1.</p>'),[]);
});

test('outline pages carry the label, summary, sources with licences, shared chrome and plan-order neighbours',()=>{
 const topics=planTopics(plan);
 for(const [i,t] of topics.entries()){
  if(t.status!=='outline')continue;
  const text=files.get(outlineHref(t.id));assert.ok(text,t.id);
  assert.match(text,/<div class="topic-status">Outline<\/div><h1>/);assert.ok(text.includes(`<h1>${escape(t.title)}</h1>`));assert.ok(text.includes(escape(t.summary)));
  for(const url of t.sources){const s=sources.sources.find(x=>x.url===url);assert.ok(text.includes(`href="${escape(url)}">${escape(s.title)}</a> · Licence: ${escape(s.license)}`),url);}
  assert.match(text,/<nav class="on-this-page" aria-label="On this page"><a href="#summary">Summary<\/a><a href="#sources">Sources<\/a><\/nav>/);
  assert.match(text,/<nav class="study-tools container"/);assert.match(text,/Rights &amp; takedown/);
  const bar=text.match(/<nav class="lesson-sequence"[^>]*>([\s\S]*?)<\/nav>/)[1];
  assert.match(bar,i?new RegExp(`Builds on: ${escape(topics[i-1].title)}`):/Builds on: Start here/);
  assert.match(bar,i+1<topics.length?new RegExp(`Next: ${escape(topics[i+1].title)}`):/Next: End of this path/);
  if(t.textbook){const book=plan.textbooks.find(b=>b.id===t.textbook.id);assert.ok(text.includes(`<p class="source-citation">Textbook: ${escape(book.short??book.citation)}, section ${escape(t.textbook.section)}.</p>`),t.id);}
  else assert.doesNotMatch(text,/Textbook:/,t.id);
 }
});

/** A scratch copy of the site and content, with the plan replaced by change(plan). */
function scratch(change){
 const dir=fs.mkdtempSync(path.join(os.tmpdir(),'template-plan-'));
 fs.cpSync(path.join(starter,'site'),path.join(dir,'site'),{recursive:true});fs.cpSync(path.join(starter,'content'),path.join(dir,'content'),{recursive:true});
 const p=structuredClone(starterPlan);change?.(p);fs.writeFileSync(path.join(dir,'content/course-plan.json'),JSON.stringify(p,null,2));
 return dir;
}
const read=(dir,name)=>fs.readFileSync(path.join(dir,'site',name),'utf8');
const exists=(dir,name)=>fs.existsSync(path.join(dir,'site',name));

test('generator creates outline pages, flips a reached topic to a redirect stub and removes only marked pages',()=>{
 const book={id:'main',citation:'A. Author, An Example Text, 2nd ed. Example Press (2009).',short:'Author, An Example Text'};
 const dir=scratch(p=>{p.textbooks=[book];p.parts.push({id:'later-ideas',title:'Later ideas',topics:[{id:'independent-events',title:'Independent events',summary:'Two events are independent when knowing one occurred leaves the chance of the other unchanged.',textbook:{id:'main',section:'2.4'},sources:[SOURCE],status:'outline'}]});});
 try{
  const notes='<!-- site-nav -->\n<!-- /site-nav --><main><h1>Notes</h1><p>Hand-written notes.</p></main>';fs.writeFileSync(path.join(dir,'site/topics/notes.html'),notes);
  fs.writeFileSync(path.join(dir,'site/topics/retired.html'),'<p>Old</p>'+GENERATED_MARKER);
  assert.throws(()=>buildSequence(dir,{check:true}),/need rebuilding: .*topics\/independent-events.html/);
  buildSequence(dir);
  const page=read(dir,'topics/independent-events.html');
  assert.ok(page.includes(GENERATED_MARKER));assert.match(page,/<h1>Independent events<\/h1>/);
  assert.match(page,/<p class="source-citation">Textbook: Author, An Example Text, section 2\.4\.<\/p>/);
  assert.match(page,/Builds on: Complementary events/);assert.match(page,/Next: End of this path/);
  assert.match(read(dir,'index.html'),/<a href="\.\/topics\/independent-events.html">Independent events<\/a> <span class="topic-status">Outline<\/span>/);
  assert.match(read(dir,'study-guide.html'),/<h2 id="guide-later-ideas">Later ideas<\/h2>/);
  assert.match(read(dir,'reference.html'),/<section id="part-later-ideas"><h2>Later ideas<\/h2><section id="independent-events" data-outline>/);
  assert.ok(read(dir,'resources.html').includes('href="./topics/independent-events.html"'));
  assert.ok(JSON.parse(read(dir,'search-index.json')).entries.some(e=>e.url==='topics/independent-events.html'&&e.area==='Later ideas'));
  const kept=read(dir,'topics/notes.html');assert.ok(kept.endsWith('<main><h1>Notes</h1><p>Hand-written notes.</p></main>')&&!kept.includes(GENERATED_MARKER),'unmarked pages keep their content; only the shared header is refreshed');
  assert.equal(exists(dir,'topics/retired.html'),false,'marked pages for topics no longer planned are removed');
  assert.doesNotThrow(()=>buildSequence(dir,{check:true}));

  // The class reaches the topic: it becomes a lesson and its outline page becomes a redirect stub.
  const lesson=fs.readFileSync(path.join(dir,'site/practice.html'),'utf8').replace(/<main[\s\S]*<\/main>/,'<main id="main" class="container study-page"><h1>Independent events</h1><p>Original lesson.</p></main>').replace(/\n?<!-- on-this-page -->[\s\S]*?<!-- \/on-this-page -->/,'');
  fs.writeFileSync(path.join(dir,'site/independence.html'),lesson);
  const p=JSON.parse(fs.readFileSync(path.join(dir,'content/course-plan.json'),'utf8'));
  Object.assign(p.parts[1].topics[0],{status:'lesson',pages:['independence.html']});
  fs.writeFileSync(path.join(dir,'content/course-plan.json'),JSON.stringify(p,null,2));
  assert.throws(()=>buildSequence(dir,{check:true}),/need rebuilding/);
  buildSequence(dir);
  const stub=read(dir,'topics/independent-events.html');
  assert.ok(stub.includes(GENERATED_MARKER));assert.match(stub,/<meta http-equiv="refresh" content="0; url=\.\.\/independence.html">/);
  assert.match(stub,/<link rel="canonical" href="\.\.\/independence.html">/);assert.match(stub,/<a href="\.\.\/independence.html">Independent events<\/a>/);
  assert.match(stub,/<!-- site-nav -->\n<header class="site-header">/);assert.doesNotMatch(stub,/lesson-sequence/);
  assert.match(read(dir,'index.html'),/<a href="\.\/independence.html">Independent events<\/a> <span class="topic-status">Lesson<\/span>/);
  assert.match(read(dir,'independence.html'),/Builds on: Complementary events/);
  assert.ok(!JSON.parse(read(dir,'search-index.json')).entries.some(e=>e.url==='topics/independent-events.html'),'redirect stubs stay out of search');
  assert.doesNotThrow(()=>buildSequence(dir,{check:true}));
 }finally{fs.rmSync(dir,{recursive:true,force:true});}
});

test('generator refuses to overwrite an unmarked page or drop a hand-written reference entry',()=>{
 const dir=scratch();
 try{
  const target=path.join(dir,'site/topics/complementary-events.html');fs.writeFileSync(target,'<p>Hand-written.</p>');
  assert.throws(()=>buildSequence(dir),/without the generated-file marker/);assert.equal(fs.readFileSync(target,'utf8'),'<p>Hand-written.</p>');
 }finally{fs.rmSync(dir,{recursive:true,force:true});}
 const extra=scratch();
 try{
  const ref=path.join(extra,'site/reference.html');fs.writeFileSync(ref,fs.readFileSync(ref,'utf8').replace('<section id="part-foundations"><h2>Foundations</h2>','<section id="part-foundations"><h2>Foundations</h2><p>Loose note.</p>'));
  assert.throws(()=>buildSequence(extra),/would be lost/);
  fs.writeFileSync(ref,fs.readFileSync(ref,'utf8').replace('<p>Loose note.</p>','').replace('<section id="complementary-events" data-outline>','<section id="complementary-events">'));
  assert.throws(()=>buildSequence(extra),/hand-written entry/);
 }finally{fs.rmSync(extra,{recursive:true,force:true});}
});
