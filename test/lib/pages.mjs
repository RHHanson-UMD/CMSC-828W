import fs from 'node:fs';
import path from 'node:path';
export function walk(root) {
  return fs.readdirSync(root,{withFileTypes:true}).flatMap(e=>e.isDirectory()?walk(path.join(root,e.name)):[path.join(root,e.name)]).sort();
}
export function readSite(root) {
  return new Map(walk(root).map(file=>[path.relative(root,file).split(path.sep).join('/'),fs.readFileSync(file,'utf8')]));
}
