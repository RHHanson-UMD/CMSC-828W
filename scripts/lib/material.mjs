import fs from 'node:fs';
import path from 'node:path';
import {html} from '../../test/lib/html.mjs';
import {readSite} from '../../test/lib/pages.mjs';
export {readSite};
export const escape = s => String(s).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;').replaceAll("'",'&#39;');
export function replaceBlock(text, name, body) {
  const marker=`<!-- ${name} -->`;
  const parts=text.split(marker);
  if(parts.length!==3)throw new Error(`Expected exactly two ${name} markers`);
  return parts[0]+marker+'\n'+body+'\n'+marker+parts[2];
}
export function lessons(parts, files) {
  const seen=new Set(), partIds=new Set(), result=[];
  if(!Array.isArray(parts)||!parts.length)throw new Error('Sequence must have parts');
  for(const part of parts){
    if(!/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(part.id)||partIds.has(part.id)||!part.title?.trim()||!Array.isArray(part.lessons)||!part.lessons.length)throw new Error('Invalid or duplicate part');
    partIds.add(part.id);
    for(const lesson of part.lessons){
      if(!/^(?:[a-z0-9-]+\/)*[a-z0-9-]+\.html$/.test(lesson.href)||['index.html','resources.html'].includes(lesson.href)||seen.has(lesson.href)||!files.has(lesson.href)||!lesson.title?.trim())throw new Error('Invalid, duplicate or missing lesson');
      seen.add(lesson.href);result.push(lesson);
    }
  }
  return result;
}
export function sourceUsage(files, sourceData, sequence) {
  const registry=new Map();
  for(const source of sourceData.sources){
    if(!source.title?.trim()||!source.license?.trim()||registry.has(source.url)||!/^https:\/\/[^\s]+$/.test(source.url))throw new Error('Invalid or duplicate open source');
    registry.set(source.url,source);
  }
  lessons(sequence,files);
  const navigationUrls=new Set(['https://rhhanson-umd.github.io/']);
  const groups=[];
  for(const [name,text] of files){
    if(!name.endsWith('.html')||name==='resources.html')continue;
    const main=text.match(/<main\b[^>]*>([\s\S]*?)<\/main>/i)?.[1]||'';
    const sources=new Map();
    // Registered or explicitly marked sources are discovered anywhere on a page.
    // Unregistered lesson-content references also fail until a licence is supplied.
    const contentLinks=new Set(html(main.replace(/<nav\b[^>]*>[\s\S]*?<\/nav>/gi,'')).tags.filter(t=>t.tag==='a').map(t=>t.attributes.href));
    for(const {tag,attributes:a} of html(text).tags){
      if(tag!=='a'||!a.href||!/^https?:\/\//i.test(a.href))continue;
      const url=a.href.replaceAll('&amp;','&');
      if(registry.has(url)||'data-open-source' in a||(contentLinks.has(a.href)&&!navigationUrls.has(url))){
        if(!registry.has(url))throw new Error(`${name}: source needs a title and licence: ${url}`);
        sources.set(url,registry.get(url));
      }
    }
    if(sources.size){
      const title=(text.match(/<h1\b[^>]*>([\s\S]*?)<\/h1>/i)?.[1]||name).replace(/<[^>]*>/g,'');
      groups.push({name,title,sources:[...sources.values()]});
    }
  }
  return groups;
}
/** Writes each output; a null output removes that file. */
export function writeOutputs(root, outputs) {
  for(const [name,text] of outputs){
    const file=path.join(root,'site',name);
    if(text===null){fs.rmSync(file,{force:true});continue;}
    fs.mkdirSync(path.dirname(file),{recursive:true});fs.writeFileSync(file,text,{encoding:'utf8'});
  }
}
