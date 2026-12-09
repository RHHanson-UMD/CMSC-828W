import fs from 'node:fs';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import {courseNavigation} from '../site/assets/course-sequence.js';
import {courseSequence} from './lib/plan.mjs';
import {readSite} from './lib/material.mjs';
const ROOT=fileURLToPath(new URL('../',import.meta.url));
export const plain=text=>text.replace(/<[^>]*>/g,' ').replace(/&amp;/g,'&').replace(/&(?:nbsp|#160);/g,' ').replace(/&#(\d+);/g,(_,n)=>String.fromCodePoint(+n)).replace(/&(?:quot|#34);/g,'"').replace(/\s+/g,' ').trim();
export function searchIndex(files,parts=courseSequence,config=courseNavigation){
 // Lesson and outline pages in plan order; redirect stubs are skipped below.
 const areas=new Map(parts.flatMap(p=>p.lessons.map(l=>[l.href,p.title])));
 const names=[...new Set([...areas.keys(),'study-guide.html','review.html','reference.html','mastery.html','resources.html'])];
 const entries=[];
 for(const name of names){
  const page=files.get(name);if(!page)throw Error(`${name}: missing search page`);
  if(/http-equiv=["']refresh["']/i.test(page))continue;
  let main=page.match(/<main\b[^>]*>([\s\S]*?)<\/main>/)?.[1]||'';
  main=main.replace(/<!--[\s\S]*?-->/g,'').replace(/<nav\b[\s\S]*?<\/nav>/g,'').replace(/<(?:script|style)\b[\s\S]*?<\/(?:script|style)>/g,'').replace(/<[^>]+\bhidden\b[^>]*>[\s\S]*?<\/[^>]+>/g,'');
  const headings=[...main.matchAll(/<h[1-6]\b[^>]*>([\s\S]*?)<\/h[1-6]>/g)].map(m=>plain(m[1]));
  const paragraph=plain(main.match(/<p\b[^>]*>([\s\S]*?)<\/p>/)?.[1]||'');
  entries.push({title:headings[0]||plain(page.match(/<title>(.*?)<\/title>/)?.[1]||name),url:name,area:areas.get(name)||'Study tools',text:headings.concat(paragraph).join(' · ').slice(0,400)});
 }
 return {course:config.course,base:config.base,entries};
}
export function buildSearchIndex(root=ROOT){const data=searchIndex(readSite(path.join(root,'site')));fs.writeFileSync(path.join(root,'site/search-index.json'),JSON.stringify(data,null,2)+'\n');}
if(process.argv[1]&&path.resolve(process.argv[1])===fileURLToPath(import.meta.url))buildSearchIndex();
