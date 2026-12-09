// Leave-one-domain-out results for three models on four domains, summarized by the average over domains and by the
// worst domain. Each entry is the accuracy (%) on a domain when that domain is held out and the model is trained on
// the other three. A shift-severity setting lowers each model's accuracy on the domains where it relies on a cue that
// does not transfer; seeded noise varies the table. Pure, no DOM.
import {uniform} from './rng.mjs';

export const MODELS=['model 1','model 2','model 3'],DOMAINS=['1','2','3','4'];
/** Accuracy (%) at zero severity, before noise, and the drop (%) at full severity, per model and domain. Model 1 is
 *  strongest on average but leans on a cue that fails on domain 4; model 2 is steadier; model 3 is weaker overall. */
const BASE=[[91,88,86,84],[85,83,81,80],[83,80,77,78]];
const DROP=[[0,2,4,16],[1,3,5,8],[2,3,6,10]];

export const average=a=>a.reduce((s,x)=>s+x,0)/a.length;
export const worst=a=>Math.min(...a);
/** The index of the best model under a summary, ties to the smaller index. */
export const best=(rows,summary)=>rows.map(summary).reduce((b,v,i,all)=>v>all[b]?i:b,0);

/** The table at a severity s ∈ [0, 1]: accuracies rounded to one decimal, with each model's two summaries. */
export function table(s,seed=1,noise=1.5){
 const u=uniform(seed);
 const acc=BASE.map((row,m)=>row.map((a,d)=>Math.round(10*Math.min(100,Math.max(0,a-s*DROP[m][d]+noise*(2*u()-1))))/10));
 return {acc,avg:acc.map(average),min:acc.map(worst),bestAvg:best(acc,average),bestWorst:best(acc,worst)};
}
