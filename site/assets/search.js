import {validIndex,loadIndexes,mergeAndRank} from './search-core.mjs';
const form=document.getElementById('search-form'),query=document.getElementById('search-query'),scope=document.getElementById('search-scope'),status=document.getElementById('search-status'),list=document.getElementById('search-results');
const params=new URLSearchParams(location.search);query.value=params.get('q')||'';scope.value=params.get('scope')==='all'?'all':'course';
let local=null,serial=0;
try{const response=await fetch('./search-index.json');if(response.ok){const data=await response.json();if(validIndex(data))local=data;}}catch{}
async function search(){
 const current=++serial;const url=new URL(location.href);url.searchParams.set('q',query.value);if(scope.value==='all')url.searchParams.set('scope','all');else url.searchParams.delete('scope');history.replaceState(null,'',url);
 status.textContent='Searching…';const {indexes,note}=await loadIndexes({local,scope:scope.value,hostname:location.hostname});if(current!==serial)return;
 const results=mergeAndRank(indexes,query.value);list.replaceChildren();
 for(const result of results){const li=document.createElement('li'),a=document.createElement('a'),p=document.createElement('p');
  // Local preview stays under its actual hosting subpath.
  a.href=location.hostname==='rhhanson-umd.github.io'?result.url:new URL(result.relativeUrl,location.href).href;
  a.textContent=result.title+' — '+result.course;p.textContent=result.text;li.append(a,p);list.append(li);
 }
 status.textContent=(!local?'Search index unavailable. Browse the study guide. ':query.value.trim()?`${results.length} ${results.length===1?'result':'results'}. `:'Enter a topic to search. ')+note;
}
form.addEventListener('submit',event=>{event.preventDefault();search();});scope.addEventListener('change',search);search();
