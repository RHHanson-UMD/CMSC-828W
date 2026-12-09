import test from 'node:test';
import assert from 'node:assert/strict';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import {spawnSync} from 'node:child_process';
import {readSite} from './lib/pages.mjs';
import {html} from './lib/html.mjs';
import {coursePlan,planTopics,outlineHref} from '../scripts/lib/plan.mjs';
import {navigationOutput,header,onPageProblems} from '../scripts/build-navigation.mjs';
import fs from 'node:fs';
const root=fileURLToPath(new URL('../',import.meta.url)),files=readSite(path.join(root,'site'));
function normalize(name,block){return block.replace(/ aria-current="page"/g,'').replace(/href="([^"#]+)(#[^"]*)?"/g,(_,href,hash='')=>`href="${new URL(href,'https://example.test/course/'+name).pathname}${hash}"`);}
test('every HTML page shares exactly one normalized header and study-tools block',()=>{
 let expected;
 for(const [name,text] of files){if(!name.endsWith('.html'))continue;
  assert.equal(text.split('<!-- site-nav -->').length,2,name);assert.equal(text.split('<!-- /site-nav -->').length,2,name);
  const block=text.split('<!-- site-nav -->')[1].split('<!-- /site-nav -->')[0];const normalized=normalize(name,block);
  expected??=normalized;assert.equal(normalized,expected,name);
  for(const [label,labels] of [['Primary',['Topics','Study guide','Resources','Search','All courses']],['Study tools',['Mixed review','Reference sheet','Mastery checks']]]){
   const nav=block.match(new RegExp(`<nav[^>]*aria-label="${label}"[^>]*>([\\s\\S]*?)<\\/nav>`))[1];
   const anchors=[...nav.matchAll(/<a\b([^>]*)>(.*?)<\/a>/g)];assert.deepEqual(anchors.map(a=>a[2]),labels,name);
   for(const a of html(nav).tags.filter(t=>t.tag==='a')){assert.ok(!a.attributes.href.startsWith('#'));if(a.attributes['aria-current'])assert.equal(new URL(a.attributes.href,'https://example.test/course/'+name).pathname,'/course/'+name);}
  }
  assert.doesNotMatch(text,/Learning path|href="#path"|id="path"/i);
  assert.doesNotMatch(text,/https:\/\/rhhanson-umd.github.io\/(?:resources.html|#resources)/);
 }
});
test('Topics and study guide have identical planned area and topic order with the links each topic has',()=>{
 const catalog=files.get('index.html').split('<!-- lesson-catalog -->')[1],guide=files.get('study-guide.html').split('<!-- study-guide -->')[1];
 const ids=s=>[...s.matchAll(/data-topic="([^"]+)"/g)].map(m=>m[1]);const topics=planTopics(coursePlan),expected=topics.map(t=>t.id);assert.deepEqual(ids(catalog),expected);assert.deepEqual(ids(guide),expected);
 assert.deepEqual([...guide.matchAll(/<h2[^>]*>(.*?)<\/h2>/g)].map(m=>m[1]),coursePlan.parts.map(p=>p.title));
 // Every topic is either a lesson or an outline; once the course is complete there are no outline topics left.
 assert.ok(topics.every(t=>t.status==='lesson'||t.status==='outline'));
 for(const t of topics){
  const row=guide.match(new RegExp(`<li data-topic="${t.id}">([\\s\\S]*?)<\\/li>`))[1],labels=[...row.matchAll(/<a[^>]*>(.*?)<\/a>/g)].map(m=>m[1]);
  assert.ok(files.get('reference.html').includes(`id="${t.id}"`),t.id);
  if(t.status==='lesson'){
   // Mastery anchors are checked for lesson topics only; an outline topic has no checks yet to link.
   assert.deepEqual(labels,['Lesson','Practice','Reference','Mastery']);assert.ok(files.get('mastery.html').includes(`id="${t.mastery??t.id}"`),t.id);
   if(t.review)assert.ok(files.get('review.html').includes(`id="${t.review}"`),t.id);
  }else{
   assert.deepEqual(labels,['Outline','Reference']);assert.match(row,new RegExp(`href="./${outlineHref(t.id)}"`));
  }
 }
});
test('in-page navigation follows section order and --check detects generated drift',()=>{
 const outlines=planTopics(coursePlan).filter(t=>t.status==='outline').map(t=>outlineHref(t.id));
 for(const name of outlines)assert.deepEqual([...files.get(name).match(/<nav class="on-this-page"[^>]*>([\s\S]*?)<\/nav>/)[1].matchAll(/>([^<]+)<\/a>/g)].map(m=>m[1]),['Summary','Sources'],name);
 for(const name of ['review.html','reference.html','mastery.html','resources.html',...outlines]){
  const text=files.get(name),nav=text.match(/<nav class="on-this-page"[^>]*>([\s\S]*?)<\/nav>/);assert.ok(nav,name);
  const links=html(nav[1]).tags.filter(t=>t.tag==='a');const positions=links.map(l=>text.indexOf(`id="${l.attributes.href.slice(1)}"`));assert.deepEqual(positions,[...positions].sort((a,b)=>a-b));assert.ok(positions.every(n=>n>0));
 }
 const check=spawnSync(process.execPath,['scripts/build-sequence.mjs','--check'],{cwd:root,encoding:'utf8'});assert.equal(check.status,0,check.stderr);
 const nested=header('visualizations/example.html');assert.match(nested,/href="..\/resources.html"/);
 const drift=new Map(files);drift.set('review.html',files.get('review.html').replace('>Topics<','>Wrong<'));assert.notEqual(navigationOutput(drift).get('review.html'),drift.get('review.html'));
});
test('every on-this-page row sits in the header-aligned container after the study tools, with at least 2 links',()=>{
 let rows=0;
 for(const [name,text] of files){
  if(!name.endsWith('.html'))continue;
  assert.deepEqual(onPageProblems(text,name),[]);
  for(const m of text.matchAll(/<nav class="on-this-page"[^>]*>([\s\S]*?)<\/nav>/g)){
   rows++;
   assert.ok(text.slice(0,m.index).endsWith('</nav>\n<!-- /site-nav -->\n<!-- on-this-page --><div class="container">'),name);
   const hrefs=[...m[1].matchAll(/href="([^"]+)"/g)].map(x=>x[1]);
   assert.ok(hrefs.length>=2,name);
   for(const h of hrefs)assert.ok(h.startsWith('#')&&text.includes(`id="${h.slice(1)}"`),name+' '+h);
  }
 }
 assert.ok(rows>=4);
 assert.doesNotMatch(files.get('index.html'),/class="on-this-page"/);
 const out=navigationOutput(files);for(const [name,text] of out)assert.equal(text,files.get(name),name);
 const css=fs.readFileSync(path.join(root,'site/assets/styles.css'),'utf8');
 assert.match(css,/\.on-this-page\{[^}]*color:var\(--muted\)[^}]*border-bottom:1px solid var\(--line\)/);
 assert.match(css,/\.on-this-page a:hover,\.on-this-page a:focus-visible\{color:var\(--mint\)\}/);
 assert.match(css,/@media print\{\.study-tools,\.on-this-page\{display:none!important\}\}/);
});
