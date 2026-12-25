let timeline,activeClips,request=0;
function sourceFrame(frame){
 for(const c of activeClips||[]){if(frame<c.length)return c.from+frame;frame-=c.length}
 return 0;
}
function editedFrame(frame){
 return draft.outputFrame(activeClips||[],frame);
}
let pendingPhoto=null;
function showLive(){
 if(!timeline||versions.value!=='live')return;
 const opts={...timeline.opts,shape:$('#shape').value,color:$('#color').value,font:$('#font').value};
 for(const k in fields)opts[k]=$('#'+k).checked;
 const nodes=$('#lines').querySelectorAll('article span');
 const words=timeline.words.map((w,i)=>({...w,text:nodes[i]?.textContent??w.text}));
 activeClips=opts.trim?timeline.clips:[{from:0,length:Math.ceil(timeline.duration*30)}];
 const initial=words[1]?.timestamp[0]??words[0]?.timestamp[0]??0;
 const focus=pendingPhoto;
 pendingPhoto=null;
 const marker=focus&&draft.imageTrack(readCards(),activeClips).find(x=>x.cue.items[0]===focus.id&&x.cue.at===focus.at);
 const frame=marker?marker.start+Math.min(24,Math.floor(marker.length/2)):Math.round(editedFrame(initial*30+2));
 draft.show({...timeline,clips:activeClips,words,opts,faces:opts.face?timeline.faces:[],cues:manual?readCards().sort((a,b)=>a.at-b.at):timeline.cues,media:'/media?id='+current+'&file='},frame);
 if(marker)draft.seek(frame,false);
}
window.liveTime=(frame,total)=>{
 if(versions.value!=='live')return;
 $('#progress').value=1000*frame/total;
 $('#clock').textContent=fmt(frame/30)+' / '+fmt(total/30);
 const time=sourceFrame(frame)/30;
 const i=take.words.findIndex(w=>w.timestamp[0]<=time&&time<w.timestamp[1]);
 drawWave();follow(i);
};
async function prepareLive(){
 beginTask('Preparing preview…');
 const ticket=++request;
 timeline=null;
 draft.hide();
 statusText('Preparing edited preview…');
 try{
  const res=await fetch('/draft?id='+current,{method:'POST'});
  if(!res.ok)throw Error('Preview unavailable. Retry with Save edits.');
  const data=await res.json();
  if(ticket!==request)return;
  timeline=data;
  if(versions.value==='live')showLive();
  statusText(data.warning||'Edited preview ready');
 }catch(e){
  if(ticket!==request)return;
  statusText(e.message,true);versions.value='';playVersion();
 }finally{finishTask()}
}
function refreshLive(){
 if(!take)return;
 if(versions.value!=='live'){versions.value='live';playVersion(true)}else showLive();
}
$('#motion').addEventListener('close',refreshLive);
$('main').addEventListener('input',e=>{
 if(e.target.closest('#lines,#controls,#font,#color,#shape')){
   refreshLive();
   if(['normalize','denoise','trim','face'].includes(e.target.id))statusText('Save edits to reprocess framing, cuts and audio');
 }
});
