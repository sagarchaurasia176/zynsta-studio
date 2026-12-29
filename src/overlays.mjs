// Source times are stored on disk. Holds run on the edited clock so a silence
// cut cannot consume an image or hide it behind the next automatic diagram.
export function outputFrame(clips,source){
 let offset=0;
 for(const clip of clips){
  if(source<clip.from+clip.length)return offset+Math.max(0,source-clip.from);
  offset+=clip.length;
 }
 return offset;
}
export function imageTrack(cues,clips){
 const end=clips.reduce((n,c)=>n+c.length,0);
 const images=cues.filter(c=>c.type==='image').sort((a,b)=>a.at-b.at);
 return images.map((cue,i)=>{
  const start=Math.min(Math.max(0,end-1),Math.round(outputFrame(clips,cue.at*30)));
  const next=images[i+1];
  const stop=next?Math.round(outputFrame(clips,next.at*30)):end;
  return {cue,start,length:Math.min(132,stop-start,end-start)};
 });
}
export function photoScene(track,frame){
 const item=track.findLast(x=>x.start<=frame);
 if(!item||frame>=item.start+item.length)return;
 const f=frame-item.start;
 const fade=Math.min(12,Math.max(1,Math.floor(item.length/4)));
 const p=Math.min(1,(f+1)/fade,(item.length-f)/fade);
 return {cue:item.cue,n:-1,d:item.length/30,elapsed:f/30,p:p*p*(3-2*p)};
}
export function matchPhrase(words,phrase){
 const tokens=s=>s.toLowerCase().match(/[\p{L}\p{N}]+/gu)||[];
 const target=tokens(phrase);
 if(!target.length)return [];
 const parts=words.flatMap((w,i)=>tokens(w.text).map(text=>({text,i})));
 return parts.flatMap(({i},start)=>{
  if(!target.every((text,k)=>parts[start+k]?.text===text))return [];
  const at=words[i].timestamp[0];
  return Number.isFinite(at)?[at]:[];
 });
}

// Motion runs on a normalized 3.35 second clock. Prefer the actual first
// mention of each step, allowing enough time for the last label to appear.
export function revealTimes(cue,words,duration){
 if(!['flow','compare','list'].includes(cue.type)||cue.items.length<2||cue.items.length>3)return;
 const nearby=words.filter(w=>w.timestamp[0]>=cue.at-.4&&w.timestamp[0]<cue.at+duration);
 const starts=cue.items.map(item=>matchPhrase(nearby,item)[0]);
 if(starts.some((at,i)=>!Number.isFinite(at)||(i>0&&at<=starts[i-1])))return;
 return starts.map(at=>Math.max(0,Math.min(2.65,(at-cue.at)*3.35/duration)));
}
