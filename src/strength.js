// How far did the other marks disagree with this one? Cut-offs were chosen on tuning questions; how often each
// label marked a real switch on held-out questions is in results/round3.json.
export const CUTS={words:[.5,.7],meaning:[.6,.8]}
export const LABELS=['Weak','Medium','Strong']
export const strength=(suspicion,kind)=>CUTS[kind].filter(c=>suspicion>=c).length
