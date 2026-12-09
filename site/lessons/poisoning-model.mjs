// Partition-and-vote certificates against poisoning. Each of k base classifiers is trained on its own partition and
// casts one vote; one inserted or deleted training sample changes at most one partition, hence at most one vote.
// Seeded votes, the plurality prediction (ties to the smaller class index), the certified count and the worst-case
// attack. Pure, no DOM.
import {uniform} from './rng.mjs';

export const CLASSES=['A','B','C'];

/** Seeded votes of k partitions over the classes, drawn with probabilities probs. */
export function votes(seed=1,k=50,probs=[0.55,0.3,0.15]){
 const u=uniform(seed);
 return Array.from({length:k},()=>{let r=u(),c=0;while(c<probs.length-1&&r>=probs[c]){r-=probs[c];c++;}return c;});
}
export const counts=(v,classes=CLASSES.length)=>v.reduce((n,c)=>{n[c]++;return n;},Array(classes).fill(0));
/** Plurality vote, ties broken towards the smaller class index. */
export const predict=n=>n.reduce((best,x,c)=>x>n[best]?c:best,0);

/** The number of poisoned samples (insertions or deletions) that certainly cannot change the prediction:
 *  min over c ≠ A of ⌊(n_A − n_c − [c < A])/2⌋, where [c < A] is 1 when c would win a tie. */
export function certifiedCount(n){
 const a=predict(n);let best=Infinity;
 n.forEach((x,c)=>{if(c!==a)best=Math.min(best,Math.floor((n[a]-x-(c<a?1:0))/2));});
 return best;
}
/** The class that is cheapest to promote: the one attaining the minimum above. */
export function runnerUp(n){
 const a=predict(n);let best=null,cost=Infinity;
 n.forEach((x,c)=>{if(c===a)return;const r=Math.floor((n[a]-x-(c<a?1:0))/2);if(r<cost){cost=r;best=c;}});
 return best;
}

/** The worst case for m poisoned samples: each changes one partition that votes for the original prediction so that
 *  it votes for the runner-up instead. Returns the new votes, the poisoned partitions and the new prediction. */
export function attack(v,m){
 const n=counts(v),a=predict(n),b=runnerUp(n),out=[...v],poisoned=[];
 for(let j=0;j<out.length&&poisoned.length<m;j++)if(out[j]===a){out[j]=b;poisoned.push(j);}
 const after=counts(out);
 return {votes:out,poisoned,before:n,after,original:a,target:b,prediction:predict(after),flipped:predict(after)!==a};
}
