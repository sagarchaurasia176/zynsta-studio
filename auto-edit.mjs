import {lessonCues} from './lessons.mjs';
import {autoCues,validCues} from './director.mjs';
import {outputFrame} from './src/overlays.mjs';
import {suggest} from './suggest.mjs';

// Keep the original source clock in motion.json, but reserve space on the
// playback clock. A silence cut can otherwise put two scenes on top of each other.
export function arrangeScenes({words,duration,clips,existing=[],matches=[],diagrams=[],intensity=2,look}){
 const end=clips.reduce((sum,c)=>sum+c.length,0);
 const frame=c=>Math.round(outputFrame(clips,c.at*30));
 const cues=[...existing];
 const occupied=cues.map(frame);
 const spacing=({1:148,2:106,3:87})[intensity]||106;
 const insert=cue=>{
   const start=frame(cue);
   if(cues.length>=150||start<0||start>end-45||
      !clips.some(c=>cue.at*30>=c.from&&cue.at*30<c.from+c.length))return;
   // A photo holds for 132 frames. Diagrams can transition directly to the next idea.
   if(occupied.some((f,i)=>Math.abs(start-f)<((start<f?cue:cues[i]).type==='image'?132:spacing)))return;
   if(cue.type==='image'&&cues.some(c=>c.type==='image'&&c.items[0]===cue.items[0]))return;
   cues.push(cue);occupied.push(start);
 };
 matches.forEach(insert);
 const lesson=look==='technical'?lessonCues(words):[];
 lesson.forEach(insert);
 diagrams.forEach(insert);
 if(!lesson.length)autoCues(words).forEach(insert);
 return validCues(cues,duration);
}

export async function autoEdit({dir,words,duration,clips,existing,assets,run,look='technical',intensity=2,local=false}){
 let proposals={matches:[],cues:[]},fallback=false;
 const photos=existing.filter(c=>c.type==='image');
 if(!local&&words.some(w=>w.text.trim())){
   try{
     proposals=await suggest(words,duration,
       `Direct a coherent ${look} video. ${['','Leave frequent presenter-only passages.','Balance examples with presenter shots.','Illustrate every substantive passage. Keep related ideas connected.'][intensity]}`,
       run,photos,false,{dir,assets,look,intensity});
   }catch{fallback=true}
 }
 const diagrams=proposals.cues.filter(c=>c.type!=='image');
 const keepCurrent=fallback||(!local&&!proposals.matches.length&&!diagrams.length&&!(look==='technical'&&lessonCues(words).length));
 const cues=arrangeScenes({words,duration,clips,existing:keepCurrent?existing:photos,
   matches:proposals.matches,diagrams,look,intensity});
 const used=new Set(cues.filter(c=>c.type==='image').map(c=>c.items[0]));
 return {cues,fallback,unused:assets.filter(id=>!used.has(id))};
}
