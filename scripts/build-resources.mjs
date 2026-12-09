import fs from 'node:fs';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import {escape as e,readSite,replaceBlock,sourceUsage,writeOutputs} from './lib/material.mjs';
import {courseSequence} from './lib/plan.mjs';
const ROOT=fileURLToPath(new URL('../',import.meta.url));
export function resourcesOutput(files, sources, sequence=courseSequence) {
  const groups=sourceUsage(files,sources,sequence);
  const rows=groups.map(g=>`<section><h3><a href="./${e(g.name)}">${e(g.title)}</a></h3><ul>`+g.sources.map(s=>`<li><a href="${e(s.url)}">${e(s.title)}</a><p class="source-url">${e(s.url)}</p><p>Licence: ${e(s.license)}</p></li>`).join('')+'</ul></section>').join('\n');
  return new Map([['resources.html',replaceBlock(files.get('resources.html'),'open-sources',rows||'<p>No open sources are linked yet.</p>')]]);
}
export function buildResources(root=ROOT) {
  const files=readSite(path.join(root,'site'));
  const sources=JSON.parse(fs.readFileSync(path.join(root,'content/open-sources.json'),'utf8'));
  writeOutputs(root,resourcesOutput(files,sources));
}
if(process.argv[1]&&path.resolve(process.argv[1])===fileURLToPath(import.meta.url))buildResources();
