import test from 'node:test';import assert from 'node:assert/strict';
import {checkSite,outside} from '../scripts/static_checks.mjs';import {readSite} from './lib/pages.mjs';
import {fileURLToPath} from 'node:url';
const site=fileURLToPath(new URL('../site/',import.meta.url));
test('real site passes structural checks',()=>assert.deepEqual(checkSite(readSite(site),site),[]));
for(const [label,source,extra] of [
 ['file','<a href="missing.html">x</a>'],['anchor','<a href="#missing">x</a>'],['duplicate','<i id="x"></i><b id="x"></b>'],['label','<input id="x">'],['module','<script type="module">export const = ;</script>'],['portal','<a href="https://rhhanson-umd.github.io/#resources">x</a>'],['escape','<a href="../outside.html">x</a>'],['script','<script src="missing.js"></script>']
])test(`fixture catches ${label}`,()=>assert.equal(checkSite(new Map([['index.html',source],...(extra||[])])).length,1));
test('containment distinguishes parent traversal from a sibling-like name',()=>{assert.equal(outside('/a/site','/a/outside'),true);assert.equal(outside('/a/site','/a/site/..notes.html'),false);});
test('vendor syntax excluded and attributes in script/comment ignored',()=>assert.deepEqual(checkSite(new Map([['index.html',`<!-- <b id="x"> --><script>const x='<i id="x">';</script><i id="x"></i>`],['assets/vendor/broken.mjs','export const = ;']])),[]));
test('JS file syntax is checked on stdin',()=>assert.equal(checkSite(new Map([['bad.mjs','export const = ;']])).length,1));

test('unidentified controls cannot inherit an unrelated wrapping label',()=>assert.equal(checkSite(new Map([['index.html','<label>Named<input></label><input>']])).length,1));
test('cross-page escaped fragments and directory index',()=>assert.deepEqual(checkSite(new Map([['index.html','<a href="other/#a%20b">x</a>'],['other/index.html','<b id="a b"></b>']])),[]));
