/** Shared course-index schema and dependency-free federation. */
export const COURSE_BASES=['/ENEE-620/','/ENEE-630/','/ENEE-641/'];
export function validIndex(index){
 if(!index||typeof index.course!=='string'||!index.course.trim()||typeof index.base!=='string'||!/^\/(?:[A-Za-z0-9_-]+\/)*$/.test(index.base)||!Array.isArray(index.entries))return false;
 return index.entries.every(e=>{
  if(!e||!['title','url','area','text'].every(k=>typeof e[k]==='string')||!e.title||!e.url||/^(?:[a-z]+:|\/)|(?:^|\/)\.\.(?:\/|$)/i.test(e.url))return false;
  try{const u=new URL(e.url,'https://rhhanson-umd.github.io'+index.base);return u.origin==='https://rhhanson-umd.github.io'&&u.pathname.startsWith(index.base);}catch{return false;}
 });
}
const normal=s=>s.normalize('NFKC').toLowerCase().replace(/[^\p{L}\p{N}]+/gu,' ').trim();
export function mergeAndRank(indexes,query){
 const terms=normal(query).split(/\s+/).filter(Boolean),results=[],seen=new Set();
 if(!terms.length)return results;
 for(const index of indexes){
  if(!validIndex(index))continue;
  for(const entry of index.entries){
   const title=normal(entry.title),area=normal(entry.area),body=normal(entry.text),all=title+' '+area+' '+body;
   if(!terms.every(t=>all.includes(t)))continue;
   const url=new URL(entry.url,'https://rhhanson-umd.github.io'+index.base);const absolute=url.pathname+url.search+url.hash;
   if(seen.has(absolute))continue;seen.add(absolute);
   const score=terms.reduce((n,t)=>n+(title.includes(t)?10:area.includes(t)?4:1),0);
   results.push({...entry,relativeUrl:entry.url,url:absolute,course:index.course,score});
  }
 }
 return results.sort((a,b)=>b.score-a.score||a.course.localeCompare(b.course,'en')||a.title.localeCompare(b.title,'en')||a.url.localeCompare(b.url,'en'));
}
export async function loadIndexes({local,scope='course',hostname='rhhanson-umd.github.io',fetchIndex=async base=>{const response=await fetch(base+'search-index.json');if(!response.ok)throw Error('Index unavailable');return response.json();}}){
 const indexes=validIndex(local)?[local]:[];
 if(scope!=='all')return {indexes,note:''};
 if(hostname!=='rhhanson-umd.github.io')return {indexes,note:'Local preview searches only the local index.'};
 const results=await Promise.all(COURSE_BASES.filter(b=>b!==local?.base).map(async base=>{try{const index=await fetchIndex(base);return validIndex(index)&&index.base===base?index:null;}catch{return null;}}));
 indexes.push(...results.filter(Boolean));
 return {indexes,note:results.some(r=>!r)?'Some courses could not be searched.':''};
}
