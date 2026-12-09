// Federated averaging (FedAvg) on two quadratic clients in two dimensions. Client k has the loss
// F_k(θ) = ½ (θ − c_k)ᵀ A_k (θ − c_k) and a share p_k of the data; the global objective is F = Σ p_k F_k. Each round,
// both clients start from the server's θ, take E full-gradient steps of size η on their own loss, and the server
// averages the results with weights p_k. With different curvatures A_k, more local steps pull each client further
// toward its own optimum and the averaged iterate settles away from the minimizer of F: client drift. Pure, no DOM.

export const CLIENTS=[
 {c:[-1.5,1],A:[[3,0],[0,0.4]]},
 {c:[1.5,-1],A:[[0.4,0],[0,3]]},
];
export const DEFAULTS={E:5,share:0.5,eta:0.2,rounds:25,start:[-2.5,-2.5]};

/** The data-size-weighted average Σ n_k v_k / Σ n_k of numbers or vectors. */
export function fedAvg(values,sizes){
 const n=sizes.reduce((a,b)=>a+b,0);
 if(!(n>0))throw new RangeError('sizes must have a positive sum');
 if(typeof values[0]==='number')return values.reduce((t,v,k)=>t+sizes[k]*v,0)/n;
 return values[0].map((_,d)=>values.reduce((t,v,k)=>t+sizes[k]*v[d],0)/n);
}

const mul=(M,v)=>[M[0][0]*v[0]+M[0][1]*v[1],M[1][0]*v[0]+M[1][1]*v[1]];
const mm=(P,Q)=>[[P[0][0]*Q[0][0]+P[0][1]*Q[1][0],P[0][0]*Q[0][1]+P[0][1]*Q[1][1]],[P[1][0]*Q[0][0]+P[1][1]*Q[1][0],P[1][0]*Q[0][1]+P[1][1]*Q[1][1]]];
const add=(P,Q,a=1,b=1)=>P.map((r,i)=>r.map((x,j)=>a*x+b*Q[i][j]));
const I=[[1,0],[0,1]];
function solve(M,b){const det=M[0][0]*M[1][1]-M[0][1]*M[1][0];return [(b[0]*M[1][1]-M[0][1]*b[1])/det,(M[0][0]*b[1]-b[0]*M[1][0])/det];}

export const loss=(client,t)=>{const d=[t[0]-client.c[0],t[1]-client.c[1]],Ad=mul(client.A,d);return 0.5*(d[0]*Ad[0]+d[1]*Ad[1]);};
export const grad=(client,t)=>mul(client.A,[t[0]-client.c[0],t[1]-client.c[1]]);

/** E local gradient steps from θ on one client: the list of iterates, θ first. */
export function localSteps(client,theta,E,eta){
 const out=[theta];let t=theta;
 for(let i=0;i<E;i++){const g=grad(client,t);t=[t[0]-eta*g[0],t[1]-eta*g[1]];out.push(t);}
 return out;
}

/** One FedAvg round: every client runs E local steps from θ, then the server takes the p-weighted average. */
export function round(theta,p,E,eta,clients=CLIENTS){
 const paths=clients.map(cl=>localSteps(cl,theta,E,eta));
 return {next:fedAvg(paths.map(q=>q.at(-1)),p),paths};
}

/** The minimizer of F = Σ p_k F_k: (Σ p_k A_k)⁻¹ Σ p_k A_k c_k. */
export function globalOptimum(p,clients=CLIENTS){
 let M=[[0,0],[0,0]],b=[0,0];
 clients.forEach((cl,k)=>{M=add(M,cl.A,1,p[k]);const Ac=mul(cl.A,cl.c);b=[b[0]+p[k]*Ac[0],b[1]+p[k]*Ac[1]];});
 return solve(M,b);
}

/** The point FedAvg converges to with E local steps. A round maps θ to Σ p_k [c_k + B_kᴱ(θ − c_k)] with
 *  B_k = I − ηA_k, so the fixed point solves (Σ p_k (I − B_kᴱ)) θ = Σ p_k (I − B_kᴱ) c_k. */
export function fixedPoint(p,E,eta,clients=CLIENTS){
 let M=[[0,0],[0,0]],b=[0,0];
 clients.forEach((cl,k)=>{
  const B=add(I,cl.A,1,-eta);let BE=I;for(let i=0;i<E;i++)BE=mm(BE,B);
  const G=add(I,BE,1,-1),Gc=mul(G,cl.c);
  M=add(M,G,1,p[k]);b=[b[0]+p[k]*Gc[0],b[1]+p[k]*Gc[1]];
 });
 return solve(M,b);
}

/** Everything the figure shows: the rounds from the start, the optimum, the fixed point and the drift. */
export function figure({E=DEFAULTS.E,share=DEFAULTS.share,eta=DEFAULTS.eta,rounds=DEFAULTS.rounds}={}){
 const p=[share,1-share],star=globalOptimum(p),fixed=fixedPoint(p,E,eta);
 const iterates=[DEFAULTS.start],locals=[];
 for(let r=0;r<rounds;r++){const s=round(iterates.at(-1),p,E,eta);locals.push(s.paths);iterates.push(s.next);}
 const last=iterates.at(-1),F=t=>CLIENTS.reduce((s,cl,k)=>s+p[k]*loss(cl,t),0);
 return {p,E,star,fixed,iterates,locals,drift:Math.hypot(fixed[0]-star[0],fixed[1]-star[1]),
  gap:F(last)-F(star),distance:Math.hypot(last[0]-star[0],last[1]-star[1])};
}
