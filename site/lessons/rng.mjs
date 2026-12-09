// Seeded pseudo-random numbers for the lesson figures. Every figure's synthetic data comes from a seed, so the same
// seed always draws the same picture. No DOM.

/** A uniform generator on [0, 1) from a 32-bit seed (the mulberry32 mixing function). */
export function uniform(seed){
 let a=seed>>>0;
 return ()=>{a=(a+0x6D2B79F5)>>>0;let t=a;t=Math.imul(t^(t>>>15),t|1);t^=t+Math.imul(t^(t>>>7),t|61);return ((t^(t>>>14))>>>0)/4294967296;};
}

/** Standard normal draws from a uniform generator, two at a time from a radius and an angle. */
export function normal(rand){
 let spare=null;
 return ()=>{
  if(spare!==null){const s=spare;spare=null;return s;}
  let u=0;while(u===0)u=rand();
  const r=Math.sqrt(-2*Math.log(u)),phi=2*Math.PI*rand();
  spare=r*Math.sin(phi);return r*Math.cos(phi);
 };
}
