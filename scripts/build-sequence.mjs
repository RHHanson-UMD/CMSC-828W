import fs from 'node:fs';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import {escape as e,readSite,replaceBlock,lessons,writeOutputs} from './lib/material.mjs';
import {coursePlan,loadPlan,loadSources,planSequence,topicHref,validatePlan} from './lib/plan.mjs';
import {navigationOutput,topicGuide} from './build-navigation.mjs';
import {searchIndex} from './build-search-index.js';
import {resourcesOutput} from './build-resources.mjs';
import {outlineOutput,referenceOutput} from './build-outlines.mjs';
const ROOT=fileURLToPath(new URL('../',import.meta.url));
/** Index Topics (every topic by part, labelled Lesson or Outline) and the Builds on / Next bar on every lesson and
 *  outline page, in plan order. */
export function sequenceOutput(files, plan=coursePlan) {
  const parts=planSequence(plan),flat=lessons(parts,files),outputs=new Map();
  const catalog=plan.parts.map(p=>`<section aria-labelledby="part-${p.id}"><h3 class="part-heading" id="part-${p.id}">${e(p.title)}</h3><ul class="lesson-catalog">`+p.topics.map(t=>`<li data-topic="${e(t.id)}"><a href="./${e(topicHref(t))}">${e(t.title)}</a> <span class="topic-status">${t.status==='lesson'?'Lesson':'Outline'}</span></li>`).join('')+'</ul></section>').join('\n');
  outputs.set('index.html',replaceBlock(files.get('index.html'),'lesson-catalog',catalog));
  for(const [i,l] of flat.entries()){
    const relative=other=>path.posix.relative(path.posix.dirname(l.href),other.href);
    const previous=i?`<a rel="prev" href="${e(relative(flat[i-1]))}">Builds on: ${e(flat[i-1].title)}</a>`:'<span>Builds on: Start here</span>';
    const next=i+1<flat.length?`<a rel="next" href="${e(relative(flat[i+1]))}">Next: ${e(flat[i+1].title)}</a>`:'<span>Next: End of this path</span>';
    const bar=`<nav class="lesson-sequence" aria-label="Lesson sequence">${previous}${next}</nav>`;
    let text=files.get(l.href);
    if(!text.includes('<!-- lesson-sequence -->')){
      if(!text.includes('</main>'))throw new Error(`${l.href}: missing main`);
      text=text.replace('</main>','<!-- lesson-sequence -->\n<!-- lesson-sequence -->\n</main>');
    }
    outputs.set(l.href,replaceBlock(text,'lesson-sequence',bar));
  }
  return outputs;
}
export function buildSequence(root=ROOT,{check=false}={}) {
  const files=readSite(path.join(root,'site')),plan=loadPlan(root),sources=loadSources(root),outputs=new Map();
  validatePlan(plan,{files,sources});
  const apply=updates=>{for(const [name,text] of updates){if(text===null)files.delete(name);else files.set(name,text);outputs.set(name,text);}};
  apply(outlineOutput(files,plan,sources));
  apply(sequenceOutput(files,plan));
  apply(new Map([['study-guide.html',replaceBlock(files.get('study-guide.html'),'study-guide',topicGuide(plan))]]));
  apply(referenceOutput(files,plan,sources));
  apply(resourcesOutput(files,sources,planSequence(plan)));
  apply(navigationOutput(files));
  apply(new Map([['search-index.json',JSON.stringify(searchIndex(files,planSequence(plan)),null,2)+'\n']]));
  if(check){
    const stale=[...outputs].filter(([name,text])=>{const file=path.join(root,'site',name),exists=fs.existsSync(file);return text===null?exists:!exists||fs.readFileSync(file,'utf8')!==text;}).map(([name])=>name);
    if(stale.length)throw Error('Generated files need rebuilding: '+stale.join(', '));
  }
  else writeOutputs(root,outputs);
}
if(process.argv[1]&&path.resolve(process.argv[1])===fileURLToPath(import.meta.url))buildSequence(ROOT,{check:process.argv.includes('--check')});
