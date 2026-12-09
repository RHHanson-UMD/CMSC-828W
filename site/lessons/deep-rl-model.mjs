// Value iteration on a small gridworld. Five columns by four rows, two walls, a goal (+1) and a trap (−1); both end
// the episode. Each move goes the intended way with probability 1 − slip and slips to each perpendicular direction
// with probability slip/2; a move into a wall or the edge stays put. Entering a cell gives its reward (−0.04 for an
// ordinary cell). V_{k+1}(s) = max_a Σ_{s′} P(s′ | s, a) [r(s′) + γ V_k(s′)], with V = 0 at the end states.
// Also the discounted return and the Q-learning target. Pure, no DOM.

/** Discounted return r₀ + γr₁ + γ²r₂ + … of a finite reward sequence. */
export const discountedReturn=(rewards,gamma)=>rewards.reduceRight((g,r)=>r+gamma*g,0);
/** The Q-learning target r + γ max_{a′} Q(s′, a′); just r when s′ ends the episode. */
export const qTarget=(r,gamma,nextQ,terminal=false)=>terminal?r:r+gamma*Math.max(...nextQ);
/** One tabular Q-learning update Q ← Q + α (target − Q). */
export const qUpdate=(q,target,alpha)=>q+alpha*(target-q);

// The layout, top row first: '.' ordinary, '#' wall, 'G' goal, 'T' trap, 'S' start (an ordinary cell).
export const LAYOUT=['....G','.#..T','...#.','S....'];
export const ACTIONS=[[-1,0,'up'],[0,1,'right'],[1,0,'down'],[0,-1,'left']];
export const DEFAULTS={gamma:0.9,slip:0.2,step:-0.04};

/** The states (non-wall cells), their rewards, which ones end the episode, and the start. */
export function grid(layout=LAYOUT,step=DEFAULTS.step){
 const cells=[];
 layout.forEach((row,r)=>[...row].forEach((ch,c)=>{if(ch!=='#')cells.push({r,c,ch,reward:ch==='G'?1:ch==='T'?-1:step,terminal:ch==='G'||ch==='T'});}));
 const index=new Map(cells.map((s,i)=>[`${s.r},${s.c}`,i]));
 return {cells,index,rows:layout.length,cols:layout[0].length,start:cells.findIndex(s=>s.ch==='S')};
}

/** P(· | s, a) as a list of [next state, probability]. */
export function transitions(g,s,a,slip=DEFAULTS.slip){
 const {r,c}=g.cells[s],out=new Map();
 const move=([dr,dc])=>g.index.get(`${r+dr},${c+dc}`)??s;
 for(const [d,p] of [[a,1-slip],[(a+1)%4,slip/2],[(a+3)%4,slip/2]]){if(p<=0)continue;const n=move(ACTIONS[d]);out.set(n,(out.get(n)??0)+p);}
 return [...out];
}

/** Σ_{s′} P(s′ | s, a) [r(s′) + γ V(s′)] for every action of a non-terminal state. */
export function actionValues(g,V,s,gamma,slip=DEFAULTS.slip){
 return ACTIONS.map((_,a)=>transitions(g,s,a,slip).reduce((t,[n,p])=>t+p*(g.cells[n].reward+gamma*V[n]),0));
}
/** One sweep of value iteration (synchronous: every state uses the previous V). */
export function backup(g,V,gamma,slip=DEFAULTS.slip){
 return g.cells.map((cell,s)=>cell.terminal?0:Math.max(...actionValues(g,V,s,gamma,slip)));
}
/** The greedy action in each non-terminal state (null at the end states); ties go to the first action. */
export function greedy(g,V,gamma,slip=DEFAULTS.slip){
 return g.cells.map((cell,s)=>{if(cell.terminal)return null;const q=actionValues(g,V,s,gamma,slip);return q.indexOf(Math.max(...q));});
}
/** V_0 = 0, V_1, …, V_k. */
export function iterate(g,gamma,k,slip=DEFAULTS.slip){
 const out=[g.cells.map(()=>0)];
 for(let i=0;i<k;i++)out.push(backup(g,out.at(-1),gamma,slip));
 return out;
}
const supDiff=(a,b)=>Math.max(...a.map((v,i)=>Math.abs(v-b[i])));
/** Value iteration run until successive sweeps differ by less than tol. */
export function converge(g,gamma,slip=DEFAULTS.slip,tol=1e-12){
 let V=g.cells.map(()=>0),k=0;
 for(;k<100000;k++){const W=backup(g,V,gamma,slip),d=supDiff(W,V);V=W;if(d<tol)break;}
 return {V,sweeps:k+1};
}

/** The number of sweeps from V_0 = 0 until successive sweeps differ by less than tol (at most max). */
export function sweepsUntil(gamma,tol=1e-6,max=2000,slip=DEFAULTS.slip){
 const g=grid();let V=g.cells.map(()=>0);
 for(let k=1;k<=max;k++){const W=backup(g,V,gamma,slip);if(supDiff(W,V)<tol)return k;V=W;}
 return max;
}

/** Everything the figure shows after k sweeps at discount γ. */
export function model({gamma=DEFAULTS.gamma,k=0,slip=DEFAULTS.slip}={}){
 const g=grid(),seq=iterate(g,gamma,k,slip),V=seq.at(-1),star=converge(g,gamma,slip).V;
 const change=k?supDiff(V,seq.at(-2)):null;
 return {g,V,k,gamma,policy:k?greedy(g,V,gamma,slip):null,change,bound:change===null?null:gamma*change/(1-gamma),
  error:supDiff(V,star),startValue:V[g.start],star};
}
