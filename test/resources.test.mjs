import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import {courseSequence} from '../scripts/lib/plan.mjs';
import {resourcesOutput} from '../scripts/build-resources.mjs';
import {sourceUsage} from '../scripts/lib/material.mjs';
import {html} from './lib/html.mjs';
import {readSite} from './lib/pages.mjs';
const root=fileURLToPath(new URL('../',import.meta.url));
const files=readSite(path.join(root,'site')),registry=JSON.parse(fs.readFileSync(path.join(root,'content/open-sources.json'),'utf8'));
test('all lesson references appear with licences under their page on Resources',()=>{
 const resources=files.get('resources.html');
 for(const l of courseSequence.flatMap(p=>p.lessons)){
  const main=files.get(l.href).match(/<main\b[^>]*>([\s\S]*?)<\/main>/)[1].replace(/<nav\b[^>]*>[\s\S]*?<\/nav>/g,'');
  const urls=html(main).tags.filter(t=>t.tag==='a'&&/^https?:/.test(t.attributes.href||'')).map(t=>t.attributes.href);
  assert.ok(urls.length,l.href);
  const group=[...resources.matchAll(/<section><h3>[\s\S]*?<\/section>/g)].map(m=>m[0]).find(s=>s.includes(`href="./${l.href}"`));assert.ok(group,l.href);
  for(const url of urls){const source=registry.sources.find(s=>s.url===url);assert.ok(source,url);assert.ok(source.license.trim());assert.ok(group.includes(`href="${url}"`));assert.ok(group.includes(source.license));}
 }
 for(const [name,text] of files)if(name.endsWith('.html')){const nav=text.match(/<nav[^>]*aria-label="Primary"[\s\S]*?<\/nav>/)[0];assert.ok([...nav.matchAll(/href="([^"]+)"/g)].some(m=>new URL(m[1],'https://example.test/c/'+name).pathname==='/c/resources.html'),name);}
 assert.match(files.get('index.html'),/>Course resources →/);
});
test('resource inventory is fresh, deterministic, page-grouped and excludes navigation',()=>{
 assert.equal(resourcesOutput(files,registry).get('resources.html'),files.get('resources.html'));
 const changed=new Map(files);changed.set('about.html','<main><h1>About the references</h1></main><footer><a data-open-source href="https://open.example/topic">Topic</a></footer>');
 assert.throws(()=>sourceUsage(changed,registry,courseSequence),/needs a title and licence/);
 const sources={sources:[...registry.sources,{url:'https://open.example/topic',title:'Topic',license:'CC0 1.0'}]};
 assert.ok(sourceUsage(changed,sources,courseSequence).some(g=>g.name==='about.html'));
 const bad=structuredClone(registry);bad.sources[0].license='';assert.throws(()=>resourcesOutput(files,bad));
 const extra=new Map(files);extra.set('extra.html','<main><a href="https://open.example/unregistered">Reference</a></main>');assert.throws(()=>resourcesOutput(extra,registry));
 const unknown=new Map(files);unknown.set('review.html',files.get('review.html').replace('</main>','<a href="https://open.example/new">New</a></main>'));assert.throws(()=>resourcesOutput(unknown,registry));
});
