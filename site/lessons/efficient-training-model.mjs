// Learning-rate schedule with linear warmup and cosine decay. Pure, no DOM; nothing random.

/** η_t for t = 0 … T. During warmup (t < warmup) the rate rises linearly, η_max · t / warmup. Afterwards it follows a
 *  half cosine from η_max down to η_min over the remaining T − warmup steps:
 *  η_t = η_min + ½(η_max − η_min)(1 + cos(π (t − warmup) / (T − warmup))). With warmup = 0 this is the plain cosine
 *  schedule η_t = η_min + ½(η_max − η_min)(1 + cos(πt / T)). */
export function rate(t,{T=100,warmup=0,etaMax=0.1,etaMin=0}={}){
 if(!(T>0)||warmup<0||warmup>=T)throw new RangeError('need 0 ≤ warmup < T');
 if(t<warmup)return etaMax*t/warmup;
 return etaMin+0.5*(etaMax-etaMin)*(1+Math.cos(Math.PI*(t-warmup)/(T-warmup)));
}

/** The whole schedule, t = 0 … T, and two summaries: the peak and the mean rate (the area under the curve per step). */
export function schedule(options={}){
 const T=options.T??100,rates=Array.from({length:T+1},(_,t)=>rate(t,options));
 return {rates,peak:Math.max(...rates),mean:rates.reduce((a,b)=>a+b,0)/rates.length};
}

/** Label smoothing with K classes and weight α: the true class gets 1 − α + α/K and every other class α/K. */
export function smoothTargets(K,alpha,trueClass){
 return Array.from({length:K},(_,k)=>(k===trueClass?1-alpha:0)+alpha/K);
}

/** Mean and sample standard deviation (divisor n − 1) of a list of scores. */
export function meanSpread(scores){
 const n=scores.length,mean=scores.reduce((a,b)=>a+b,0)/n;
 return {mean,sd:Math.sqrt(scores.reduce((a,b)=>a+(b-mean)**2,0)/(n-1))};
}
