import test from 'node:test';import assert from 'node:assert/strict';import {readSite} from './lib/pages.mjs';import {fileURLToPath} from 'node:url';
test('every page has exactly one rights footer and no moved portal anchor',()=>{
 for(const [name,text] of readSite(fileURLToPath(new URL('../site/',import.meta.url))))if(name.endsWith('.html')){
  const footers=[...text.matchAll(/<footer\b[\s\S]*?<\/footer>/g)];assert.equal(footers.length,1,name);
  const links=footers[0][0].match(/class="footer-links"[\s\S]*?<\/div>/)[0];
  assert.equal([...links.matchAll(/>Rights &amp; takedown<\/a>/g)].length,1,name);
  assert.match(links,/href="https:\/\/github.com\/RHHanson-UMD\/RHHanson-UMD.github.io\/blob\/main\/docs\/RIGHTS.md" rel="noopener noreferrer">Rights &amp; takedown/);
  assert.equal(text.includes('https://rhhanson-umd.github.io/#resources'),false,name);
 }
});
