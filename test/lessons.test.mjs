// Every lesson page follows the lesson layout and is wired into the study pages: sections in order, one interactive
// figure with a keyboard control and a pure generator, every plan source linked, a practice item, mastery checks,
// a hand-written reference entry, a figure record, and a redirect stub where the outline was.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import {coursePlan,planTopics,outlineHref} from '../scripts/lib/plan.mjs';
import {readSite} from './lib/pages.mjs';
import {html} from './lib/html.mjs';
import {checkNumericAnswer} from '../site/assets/practice-logic.mjs';

const root=fileURLToPath(new URL('../',import.meta.url)),files=readSite(path.join(root,'site'));
const registry=JSON.parse(fs.readFileSync(path.join(root,'content/open-sources.json'),'utf8')).sources;
const figures=JSON.parse(fs.readFileSync(path.join(root,'content/figures.json'),'utf8')).records;
const lessons=planTopics(coursePlan).filter(t=>t.status==='lesson'&&t.pages.some(p=>String(p.href??p).startsWith('lessons/')));
const text=s=>s.replace(/<[^>]*>/g,'').replace(/\s+/g,' ').trim();
/** The element span of the <section> with the given id (nested sections included). */
function section(page,id){
 const open=new RegExp(`<section\\b[^>]*\\bid="${id}"[^>]*>`).exec(page);if(!open)return null;
 const tags=/<section\b[^>]*>|<\/section>/g;tags.lastIndex=open.index+open[0].length;let depth=1,m;
 while((m=tags.exec(page))){depth+=m[0].startsWith('</')?-1:1;if(!depth)return page.slice(open.index,m.index+m[0].length);}
 return null;
}

test('there are lesson pages to check',()=>assert.ok(lessons.length>=23));

for(const t of lessons){
 const href=`lessons/${t.id}.html`,page=files.get(href);
 test(`${t.id}: the page has Overview, Key ideas (2–4), Interactive figure, Worked example and Sources, in order`,()=>{
  assert.ok(page,href);
  const main=page.match(/<main\b[^>]*>([\s\S]*?)<\/main>/)[1];
  assert.deepEqual([...main.matchAll(/<h2\b[^>]*>([\s\S]*?)<\/h2>/g)].map(m=>text(m[1])),['Overview','Key ideas','Interactive figure','Worked example','Sources']);
  const ideas=section(main,'key-ideas');assert.ok(ideas);
  const n=[...ideas.matchAll(/<h3\b/g)].length;assert.ok(n>=2&&n<=4,`${n} key ideas`);
  assert.equal(text(main.match(/<h1\b[^>]*>([\s\S]*?)<\/h1>/)[1]),t.title);
 });
 test(`${t.id}: one interactive figure with a labelled keyboard control, drawn by a controller over a pure generator`,()=>{
  const fig=section(page,'figure');
  assert.ok(/<svg\b[^>]*role="img"/.test(fig));
  const ranges=html(fig).tags.filter(x=>x.tag==='input'&&x.attributes.type==='range');
  assert.ok(ranges.length>=1);
  for(const r of ranges)assert.ok(fig.includes(`<label for="${r.attributes.id}"`),r.attributes.id);
  assert.match(page,new RegExp(`<script type="module" src="\\./${t.id}\\.js"></script>`));
  const controller=fs.readFileSync(path.join(root,'site/lessons',`${t.id}.js`),'utf8');
  assert.match(controller,new RegExp(`from '\\./${t.id}-model\\.mjs'`));
  const generator=fs.readFileSync(path.join(root,'site/lessons',`${t.id}-model.mjs`),'utf8').replace(/\/\/.*$/gm,'').replace(/\/\*[\s\S]*?\*\//g,'');
  assert.doesNotMatch(generator,/\b(document|window|globalThis|Math\.random|Date\.now)\b/,'the generator is pure and deterministic');
  assert.ok(fs.existsSync(path.join(root,'test',`${t.id}.test.mjs`)),'the generator has its own test');
  assert.ok(figures.some(f=>f.page===href&&f.basis==='original-computed'),'figure record');
 });
 test(`${t.id}: Sources cites the textbook section and links every plan source`,()=>{
  const sources=section(page,'sources');
  if(t.textbook)assert.ok(sources.includes(`Goodfellow, Bengio and Courville, <a href="https://www.deeplearningbook.org/">Deep Learning</a>, ${t.textbook.section}.`),t.textbook.section);
  const links=html(sources).tags.filter(x=>x.tag==='a').map(x=>x.attributes.href);
  for(const url of t.sources)assert.ok(links.includes(url),url);
  for(const m of sources.matchAll(/<a href="([^"]+)">([\s\S]*?)<\/a>/g)){
   const [,url,label]=m;
   if(/youtu\.?be/.test(url))assert.equal(label,'Lecture video',url);
   else if(url.startsWith('https://arxiv.org/'))assert.equal(label,registry.find(s=>s.url===url).title,url);
  }
  assert.doesNotMatch(page,/<iframe\b/);
 });
 test(`${t.id}: practice item, mastery checks, reference entry and outline redirect`,()=>{
  const item=section(files.get('review.html'),t.review);assert.ok(item,t.review);
  const form=html(item).tags.find(x=>x.tag==='form'),answer=Number(form.attributes['data-answer']),tol=Number(form.attributes['data-tolerance']);
  assert.ok(Number.isFinite(answer)&&tol>=0);
  assert.equal(checkNumericAnswer(form.attributes['data-answer'],answer,tol).status,'correct');
  assert.match(item,/data-hint hidden>Hint: /);assert.match(item,/<summary>Independent check<\/summary>/);
  const mastery=section(files.get('mastery.html'),t.mastery);assert.ok(mastery,t.mastery);
  const boxes=html(mastery).tags.filter(x=>x.tag==='input'&&x.attributes.type==='checkbox').map(x=>x.attributes.id);
  assert.ok(boxes.length>=1&&boxes.length<=2);assert.deepEqual(boxes,boxes.map((_,i)=>`${t.mastery}-m${i+1}`));
  const ref=section(files.get('reference.html'),t.id);assert.ok(ref);assert.doesNotMatch(ref,/data-outline/);
  assert.match(files.get(outlineHref(t.id)),new RegExp(`http-equiv="refresh" content="0; url=\\.\\./lessons/${t.id}\\.html"`));
 });
}
