import test from 'node:test';import assert from 'node:assert/strict';import fs from 'node:fs';import path from 'node:path';import {fileURLToPath} from 'node:url';import {createHash} from 'node:crypto';import {spawnSync} from 'node:child_process';import {walk} from './lib/pages.mjs';
const root=fileURLToPath(new URL('../',import.meta.url)),vendor=path.join(root,'scripts/vendor/portal-99e3aeb');
test('pinned figure files match normalized SHA256',()=>{for(const line of fs.readFileSync(path.join(vendor,'SHA256SUMS'),'utf8').trim().split('\n')){const [hash,file]=line.split('  ');const bytes=fs.readFileSync(path.join(vendor,file),'utf8').replaceAll('\r\n','\n');assert.equal(createHash('sha256').update(bytes).digest('hex'),hash,file);}});
test('figure metadata validates and covers each real image once',()=>{
 const result=spawnSync('python3',[path.join(vendor,'scripts/validate_figures.py'),'content/figures.json'],{cwd:root,encoding:'utf8'});assert.equal(result.status,0,result.stdout+result.stderr);
 const figures=JSON.parse(fs.readFileSync(path.join(root,'content/figures.json'),'utf8')).records;
 const images=walk(path.join(root,'site')).filter(p=>/\.(png|jpe?g|gif|webp|svg)$/i.test(p)).map(p=>path.relative(path.join(root,'site'),p).split(path.sep).join('/'));
 for(const image of images){assert.equal(/\s/.test(image),false);assert.equal(figures.filter(f=>f.page===image).length,1,image);}
 // Figures drawn by a page's own script (SVG built in the browser) are recorded against that page, which must exist.
 const drawn=figures.filter(f=>!/\.(png|jpe?g|gif|webp|svg)$/i.test(f.page));
 for(const f of drawn){assert.match(f.page,/\.html$/,f.figure_id);assert.ok(fs.existsSync(path.join(root,'site',f.page)),f.page);}
 assert.equal(figures.length-drawn.length,images.length);
});
