// Parameter counts for the risk-minimization and architectures lesson. Pure functions, no DOM; nothing random.

/** Weights plus biases of a dense layer from nIn inputs to nOut units: h = σ(Wx + b), W is nOut × nIn. */
export const denseParams=(nIn,nOut)=>nIn*nOut+nOut;

/** Weights plus biases of a convolution with kh × kw kernels, cIn input channels and cOut filters (one bias each). */
export const convParams=(kh,kw,cIn,cOut)=>kh*kw*cIn*cOut+cOut;

/** The figure's comparison for an input of height × width × channels and k output channels or units:
 *  a kernel × kernel convolution with k filters (stride 1, same padding, so the output is height × width × k),
 *  a dense layer to k units, and a dense layer with as many outputs as the convolution. */
export function comparison(k,{height=32,width=32,channels=3,kernel=3}={}){
 if(!Number.isInteger(k)||k<1)throw new RangeError('k must be a positive integer');
 const inputs=height*width*channels,outputs=height*width*k;
 return {inputs,outputs,conv:convParams(kernel,kernel,channels,k),dense:denseParams(inputs,k),denseSameShape:denseParams(inputs,outputs)};
}

/** Empirical risk: the average loss over the m training pairs. */
export function empiricalRisk(predictions,targets,loss=(p,y)=>(p-y)**2){
 if(predictions.length!==targets.length||!predictions.length)throw new RangeError('need equal, non-empty lists');
 return predictions.reduce((s,p,i)=>s+loss(p,targets[i]),0)/predictions.length;
}
