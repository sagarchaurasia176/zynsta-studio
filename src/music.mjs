import {outputFrame} from './overlays.mjs';

// Merge adjacent words into speech passages so the gain never pumps between words.
export function speechPassages(words,clips){
 const passages=[];
 for(const {timestamp:[start,end]} of words){
   if(!Number.isFinite(start))continue;
   const from=outputFrame(clips,start*30)/30;
   const to=outputFrame(clips,(end??start+.35)*30)/30;
   if(to<=from)continue;
   const last=passages.at(-1);
   if(last&&from-last.to<1)last.to=Math.max(last.to,to);
   else passages.push({from,to});
 }
 return passages;
}

export function musicGain(music,frame,fps,frames,passages){
 const t=frame/fps,remaining=(frames-frame-1)/fps;
 const fade=Math.min(music.fade,frames/(2*fps));
 const smooth=x=>{const k=Math.max(0,Math.min(1,x));return k*k*(3-2*k)};
 const envelope=fade?smooth(Math.min(t,remaining)/fade):1;
 const passage=music.duck&&passages.find(p=>t>=p.from-.28&&t<=p.to+.68);
 const duck=passage?smooth(Math.min((t-passage.from+.28)/.28,(passage.to+.68-t)/.68)):0;
 return music.volume/100*envelope*(1-.4*duck);
}
