import {outputFrame} from './overlays.mjs';

export const looks=['technical','story','cinema'];
export const layouts=['split','presenterTop','canvas'];
export const lessons=['inquiry','languages','binary','composer','fragments','identifiers','vectors','connections','prediction','weights','choices','selection','cycle','recap'];

// Measure scene lengths after silence removal. The card editor always retains
// original-source seconds so retiming a cut doesn't move a spoken anchor.
export function sceneTrack(cues,clips,opts){
 const end=clips.reduce((s,c)=>s+c.length,0);
 const candidates=cues.filter(c=>c.type==='image'||(opts.graphics&&c.type!=='title'))
   .map(cue=>({cue,start:Math.round(outputFrame(clips,cue.at*30))}))
   .filter(s=>s.start<end).sort((a,b)=>a.start-b.start);
 // A timed photo has priority for its whole hold, even when a manual
 // diagram is placed over it. A later photo can still replace it early.
 let photoEnd=-1;
 const list=candidates.filter(s=>{
   if(s.cue.type==='image'){photoEnd=s.start+132;return true}
   return s.start>=photoEnd&&!candidates.some(p=>p.start===s.start&&p.cue.type==='image');
 });
 const amount=Number(opts.intensity??2);
 const track=[];
 for(const [i,scene] of list.entries()){
   const {cue,start}=scene;
   const gap=(list[i+1]?.start??end)-start;
   if(gap<=0)continue;
   const photo=cue.type==='image';
   const max=photo?132:[0,127,180,235][amount]||180;
   const bridge=list[i+1]&&gap<=max+38&&!photo;
   const hold=cue.type==='cycle'&&!list[i+1]?Math.min(143,max):max;
   const length=bridge?gap:Math.min(gap,hold);
   const detailed=['fragments','identifiers','connections','choices','cycle','recap','terminal','compare','flow','tokens','network','image'].includes(cue.type);
   const primary=opts.look==='cinema'?'presenterTop':'split';
   let layout=primary;
   if(!photo&&['inquiry','languages','composer','prediction'].includes(cue.type))layout='split';
   else if(amount>1&&detailed&&(amount===3||i%2||photo))layout='canvas';
   else if(opts.look!=='cinema'&&(i%3===1||['vectors','selection'].includes(cue.type)))layout='presenterTop';
   if(layouts.includes(cue.layout))layout=cue.layout;
   if(length<30)layout=primary;
   track.push({...scene,layout,length,index:track.length});
 }
 return track;
}

export function sceneAt(track,frame){
 const index=track.findLastIndex(s=>s.start<=frame);
 const s=track[index];
 if(!s||frame>=s.start+s.length)return null;
 const age=frame-s.start;
 const prev=track[index-1],next=track[index+1];
 const enter=prev&&prev.start+prev.length===s.start?prev.layout:'speaker';
 const leave=next&&s.start+s.length===next.start?s.layout:'speaker';
 const edge=Math.min(10,s.length/3);
 const mix=Math.min(1,age/edge,(s.length-age)/edge);
 return {...s,elapsed:age/30,d:s.length/30,progress:age/s.length,
    neighbour:age<edge?enter:leave,mix:mix*mix*(3-2*mix)};
}
