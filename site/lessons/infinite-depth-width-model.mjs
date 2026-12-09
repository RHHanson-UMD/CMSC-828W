// Random ReLU networks at initialization: depth d, every layer of width n, h_ℓ = relu(W_ℓ h_{ℓ−1}) with independent
// entries W_ij ~ N(0, 2/n). The figure looks at log(‖h_d‖ / ‖h_0‖). Pure, no DOM; seeded.
//
// Given h_{ℓ−1}, the n entries of W_ℓ h_{ℓ−1} are independent N(0, 2‖h_{ℓ−1}‖²/n) (a Gaussian matrix times a fixed
// vector), so ‖h_ℓ‖² / ‖h_{ℓ−1}‖² = (2/n) Σ_i relu(ξ_i)² with fresh standard normals ξ_i, whatever h_{ℓ−1} was. The
// layer factors are therefore independent, and the generator draws them directly instead of multiplying matrices.
import {uniform,normal} from './rng.mjs';

/** One network's log(‖h_d‖/‖h_0‖): half the sum over layers of log((2/n) Σ_i relu(ξ_i)²). Returns −Infinity when
 *  some layer switches every unit off (probability 2^−n per layer). */
export function logRatio(depth,width,z){
 let s=0;
 for(let l=0;l<depth;l++){let q=0;for(let i=0;i<width;i++){const v=z();if(v>0)q+=v*v;}if(q===0)return -Infinity;s+=Math.log(2*q/width);}
 return s/2;
}

/** `samples` independent networks of the given depth and width, from one seed. */
export function sample({depth,width,samples=300,seed=1}){
 const z=normal(uniform(seed));
 return Array.from({length:samples},()=>logRatio(depth,width,z));
}

/** The small-ratio prediction: log(‖h_d‖/‖h_0‖) is close to normal with variance 5d/(4n) and mean −5d/(4n).
 *  Per layer, Y = (2/n) Σ relu(ξ_i)² has mean 1 and variance (4/n)(E relu(ξ)⁴ − (E relu(ξ)²)²) = (4/n)(3/2 − 1/4) = 5/n,
 *  so log Y has variance ≈ 5/n and mean ≈ −5/(2n); halve the logarithm, add d layers. */
export const prediction=(depth,width)=>({mean:-5*depth/(4*width),variance:5*depth/(4*width)});

export function summary(values){
 const v=values.filter(Number.isFinite),n=v.length,mean=v.reduce((a,b)=>a+b,0)/n;
 return {count:n,dead:values.length-n,mean,variance:v.reduce((a,b)=>a+(b-mean)**2,0)/(n-1)};
}

/** Counts of values in `bins` equal bins on [lo, hi]; values outside are left out. */
export function histogram(values,lo,hi,bins){
 const counts=new Array(bins).fill(0),w=(hi-lo)/bins;
 for(const v of values)if(v>=lo&&v<=hi)counts[Math.min(bins-1,Math.floor((v-lo)/w))]++;
 return counts;
}

/** The figure: the chosen (d, n) and the network with depth and width both doubled, same d/n. */
export function compare({depth,width,samples=300,seed=1}){
 const a=sample({depth,width,samples,seed}),b=sample({depth:2*depth,width:2*width,samples,seed:seed+101});
 return {a,b,summaryA:summary(a),summaryB:summary(b),prediction:prediction(depth,width)};
}
