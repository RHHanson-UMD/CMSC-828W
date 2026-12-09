import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import {validIndex,mergeAndRank,loadIndexes,COURSE_BASES} from '../site/assets/search-core.mjs';
import {searchIndex} from '../scripts/build-search-index.js';
import {readSite} from './lib/pages.mjs';
const root=fileURLToPath(new URL('../',import.meta.url));
const fixture=(course,base,title)=>({course,base,entries:[{title,url:'topic.html',area:'Foundations',text:'A probability model'}]});
test('generated search index matches shared schema, coverage and existing files',()=>{
 const files=readSite(path.join(root,'site')),data=JSON.parse(files.get('search-index.json'));assert.ok(validIndex(data));assert.deepEqual(data,searchIndex(files));
 assert.deepEqual(Object.keys(data).sort(),['base','course','entries']);
 for(const e of data.entries){assert.deepEqual(Object.keys(e).sort(),['area','text','title','url']);assert.ok(files.has(e.url));assert.ok(e.text.length<=400);assert.ok(!/http-equiv="refresh"/.test(files.get(e.url)));}
 for(const page of ['study-guide.html','review.html','reference.html','mastery.html','resources.html'])assert.ok(data.entries.some(e=>e.url===page));
});
test('merged ranking labels courses and constructs absolute paths safely',()=>{
 const a=fixture('ENEE 620','/ENEE-620/','Probability'),b=fixture('ENEE 630','/ENEE-630/','A model');
 const results=mergeAndRank([b,a],'probability');assert.equal(results[0].course,'ENEE 620');assert.equal(results[0].url,'/ENEE-620/topic.html');assert.equal(results[1].url,'/ENEE-630/topic.html');assert.equal(mergeAndRank([a,a],'probability').length,1);
 for(const url of ['https://evil.test/x','../outside.html','javascript:alert(1)','%2e%2e/outside.html']){const bad=structuredClone(a);bad.entries[0].url=url;assert.ok(!validIndex(bad));assert.deepEqual(mergeAndRank([bad],'probability'),[]);}
});
test('federation skips failed or malformed courses and local preview never fetches them',async()=>{
 const local=fixture('Course','/COURSE-XXX/','Probability');let calls=0;
 const result=await loadIndexes({local,scope:'all',fetchIndex:async base=>{calls++;if(base==='/ENEE-620/')return fixture('ENEE 620',base,'Probability');throw Error('Missing');}});assert.equal(calls,3);assert.equal(result.indexes.length,2);assert.equal(result.note,'Some courses could not be searched.');
 const preview=await loadIndexes({local,scope:'all',hostname:'localhost',fetchIndex:()=>{throw Error('Must not fetch');}});assert.deepEqual(preview.indexes,[local]);assert.match(preview.note,/only the local index/);
 assert.deepEqual(COURSE_BASES,['/ENEE-620/','/ENEE-630/','/ENEE-641/']);
});
