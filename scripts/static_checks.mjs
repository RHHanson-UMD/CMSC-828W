import path from 'node:path';
import {spawnSync} from 'node:child_process';
import {html} from '../test/lib/html.mjs';
export function outside(root,target) {const relative=path.relative(path.resolve(root),path.resolve(target));return relative==='..'||relative.startsWith('..'+path.sep)||path.isAbsolute(relative);}
const portalPaths=new Set(['/','/resources.html','/math/']);
function syntax(source,module) {
  if(module)return spawnSync(process.execPath,['--input-type=module','--check'],{input:source,encoding:'utf8'}).status===0;
  try{new Function(source);return true;}catch{return false;}
}
export function checkSite(files,root='/virtual/site') {
  const parsed=new Map([...files].filter(([name])=>name.endsWith('.html')).map(([name,text])=>[name,html(text)]));const issues=[];
  const ids=new Map([...parsed].map(([name,data])=>[name,data.tags.filter(t=>'id' in t.attributes).map(t=>t.attributes.id)]));
  for(const [name,data] of parsed){
    const seen=new Set();
    for(const id of ids.get(name)){if(seen.has(id))issues.push(`${name}: duplicate id ${id}`);seen.add(id);}
    const labelled=new Set(data.tags.filter(t=>t.tag==='label').map(t=>t.attributes.for).filter(Boolean));
    for(const t of data.tags){
      const a=t.attributes;
      if(['input','select','textarea'].includes(t.tag)&&a.type!=='hidden'&&!t.enclosed&&!labelled.has(a.id)&&!a['aria-label']&&!(a['aria-labelledby']&&a['aria-labelledby'].split(/\s+/).every(id=>seen.has(id))))issues.push(`${name}: unlabeled control ${a.id||t.tag}`);
      for(const field of ['href','src'])if(a[field]){
        const raw=a[field].replaceAll('&amp;','&');
        if(/^[a-z][\w+.-]*:/i.test(raw)||raw.startsWith('//')){
          try{const u=new URL(raw,'https://example.test');if(u.hostname==='rhhanson-umd.github.io'&&(!portalPaths.has(u.pathname)||u.hash))issues.push(`${name}: unsupported portal link ${raw}`);}catch{issues.push(`${name}: invalid URL ${raw}`);}continue;
        }
        const [pathname,fragment]=raw.split('#');const clean=decodeURIComponent(pathname.split('?')[0]);
        const resolved=clean.startsWith('/')?path.resolve(root,'.'+clean):path.resolve(root,path.dirname(name),clean||path.basename(name));
        if(outside(root,resolved)){issues.push(`${name}: link escapes site ${raw}`);continue;}
        let target=path.relative(root,resolved).split(path.sep).join('/');
        if(!files.has(target))target=(target?target+'/':'')+'index.html';
        if(!files.has(target)){issues.push(`${name}: missing local file ${raw}`);continue;}
        if(fragment&&!ids.get(target)?.includes(decodeURIComponent(fragment)))issues.push(`${name}: missing anchor ${raw}`);
      }
    }
    for(const script of data.scripts)if(!script.attributes.src&&script.body.trim()&&!syntax(script.body,script.attributes.type==='module'))issues.push(`${name}: inline script syntax error`);
  }
  for(const [name,source] of files)if(/\.(?:m?js)$/.test(name)&&!name.startsWith('assets/vendor/'))if(!syntax(source,name.endsWith('.mjs')||/^\s*(import|export)\b/m.test(source)))issues.push(`${name}: script syntax error`);
  return issues;
}
