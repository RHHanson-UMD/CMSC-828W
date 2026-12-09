// Every top-level site page and every lesson page closes each <section> it opens, and sections nest properly: a stack
// over <main>, <section> and their closing tags must match tag for tag and end empty. Comments, scripts and styles
// are skipped, since text inside them is not markup.
import test from 'node:test';
import assert from 'node:assert/strict';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import {readSite} from './lib/pages.mjs';

const files=readSite(fileURLToPath(new URL('../site/',import.meta.url)));
const pages=[...files.keys()].filter(n=>/^(lessons\/)?[^/]+\.html$/.test(n));
const markup=s=>s.replace(/<!--[\s\S]*?-->/g,'').replace(/<script\b[\s\S]*?<\/script>/gi,'').replace(/<style\b[\s\S]*?<\/style>/gi,'');

/** Problems with the <section> structure of an HTML string: unmatched or crossing tags, and the open/close counts. */
export function sectionProblems(html){
 const text=markup(html),problems=[],stack=[];
 const opens=(text.match(/<section\b/gi)||[]).length,closes=(text.match(/<\/section\s*>/gi)||[]).length;
 if(opens!==closes)problems.push(`${opens} <section> opening tags but ${closes} closing tags`);
 for(const m of text.matchAll(/<(\/?)(section|main)\b[^>]*>/gi)){
  const [,slash,name]=m,tag=name.toLowerCase(),line=text.slice(0,m.index).split('\n').length;
  if(!slash){stack.push({tag,line});continue;}
  const top=stack.pop();
  if(!top){problems.push(`line ${line}: </${tag}> with nothing open`);continue;}
  if(top.tag!==tag)problems.push(`line ${line}: </${tag}> closes <${top.tag}> opened on line ${top.line}`);
 }
 for(const s of stack)problems.push(`line ${s.line}: <${s.tag}> is never closed`);
 return problems;
}

test('the check finds the pages and catches unbalanced or crossing sections',()=>{
 assert.ok(pages.includes('index.html')&&pages.some(p=>p.startsWith('lessons/')),'pages found');
 assert.deepEqual(sectionProblems('<main><section><section></section></section></main>'),[]);
 assert.ok(sectionProblems('<main><section><section></section></main>').length);
 assert.ok(sectionProblems('<main><section></section></section></main>').length);
 assert.ok(sectionProblems('<section><main></section></main>').length);
 assert.deepEqual(sectionProblems('<main><!-- <section> --><script>const s="<section>";</script></main>'),[]);
});
for(const name of pages)test(`${name}: every <section> is closed and sections nest properly`,()=>{
 assert.deepEqual(sectionProblems(files.get(name)),[],path.posix.join('site',name));
});
