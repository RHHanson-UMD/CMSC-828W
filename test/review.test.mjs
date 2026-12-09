import test from 'node:test';import assert from 'node:assert/strict';import fs from 'node:fs';import {html} from './lib/html.mjs';
test('mastery keeps the existing storage key, distinct labelled checks and Clear handler',()=>{
 const source=fs.readFileSync(new URL('../site/mastery.html',import.meta.url),'utf8');assert.match(source,/CMSC-828W-mastery-v1/);assert.match(source,/removeItem\(key\)/);assert.match(source,/mastery-clear.*addEventListener\('click'/);assert.match(source,/window.print/);
 for(const t of html(source).tags)if(t.attributes.type==='checkbox')assert.equal(t.enclosed,true);
 assert.match(source,/I can explain the assumptions\./);assert.match(source,/I can check an answer independently\./);
 const review=fs.readFileSync(new URL('../site/review.html',import.meta.url),'utf8');assert.match(review,/href=".\/mastery.html"/);assert.match(review,/id="mastery-reason" hidden/);assert.doesNotMatch(review,/type="checkbox"/);
});
