export const sections=['prompt','tokenize','embedding','layers','attention','predict','generate'];
export function shot(cues,time){
 const i=cues.findLastIndex(c=>c.at<=time);
 if(i<0)return;
 const cue=cues[i],n=sections.indexOf(cue.type);
 if(cue.type==='title')return;
 const duration=(c,next)=>{
   if(storyStep(c.type)>=0||sections.includes(c.type))return 8;
   // Bridge short gaps between diagrams so the presenter doesn't bounce full screen.
   const gap=next?.at-c.at;
   return ['list','flow','compare'].includes(c.type)&&gap>4.4&&gap<=5.5?gap:4.4;
 };
 const d=Math.min((cues[i+1]?.at??Infinity)-cue.at,duration(cue,cues[i+1]));
 const elapsed=time-cue.at;
 if(elapsed>=d)return;

 const prev=cues[i-1],next=cues[i+1];
 const continuing=prev&&prev.type!=='title'&&cue.at-prev.at<=duration(prev,cue);
 const outgoing=next&&next.type!=='title'&&next.at-cue.at<=duration(cue,next);
 const p=Math.min(1,continuing?1:elapsed/.45,outgoing?1:(d-elapsed)/.45);
 return {cue,n,d,elapsed,p:p*p*(3-2*p)};
}

export const storyTypes=['overview','typing','split','pieces','stack','context','odds','append','loop'];
export function storyStep(type){return storyTypes.indexOf(type)}
