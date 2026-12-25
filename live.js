let timeline,activeClips,request=0;
function sourceFrame(frame){
 for(const c of activeClips||[]){if(frame<c.length)return c.from+frame;frame-=c.length}
 return 0;
}
function editedFrame(frame){
 return draft.outputFrame(activeClips||[],frame);
}
let pendingPhoto=null;
function showLive(source=null){
 if(!timeline||versions.value!=='live')return;
 const opts={...timeline.opts,aspect:$('#aspect').value,shape:$('#shape').value,color:$('#color').value,font:$('#font').value};
 for(const k in fields)opts[k]=$('#'+k).checked;
 const nodes=$('#lines').querySelectorAll('article span');
 const words=timeline.words.map((w,i)=>({...w,text:nodes[i]?.textContent??w.text}));
 activeClips=opts.trim?timeline.clips:[{from:0,length:Math.ceil(timeline.duration*30)}];
 const initial=words[1]?.timestamp[0]??words[0]?.timestamp[0]??0;
 const focus=pendingPhoto;
 pendingPhoto=null;
 const marker=focus&&draft.imageTrack(readCards(),activeClips).find(x=>x.cue.items[0]===focus.id&&x.cue.at===focus.at);
 const frame=marker?marker.start+Math.min(24,Math.floor(marker.length/2)):Math.round(editedFrame(source??(initial*30+2)));
 draft.show({...timeline,clips:activeClips,words,opts,faces:opts.face?timeline.faces:[],cues:manual?readCards().sort((a,b)=>a.at-b.at):timeline.cues,media:'/media?id='+current+'&file='},frame);
 if(marker||source!=null)draft.seek(frame,false);
}
window.liveTime=(frame,total)=>{
 if(versions.value!=='live')return;
 $('#seekBar').value=1000*frame/total;
 $('#clock').textContent=fmt(frame/30)+' / '+fmt(total/30);
 const time=sourceFrame(frame)/30;
 const i=take.words.findIndex(w=>w.timestamp[0]<=time&&time<w.timestamp[1]);
 drawWave();follow(i);
};
async function prepareLive(source=null){
 beginTask('Preparing preview…');
 const ticket=++request;
 timeline=null;
 draft.hide();
 statusText('Preparing edited preview…');
 try{
  const id=current;
  let res;
  for(let attempt=0;attempt<30;attempt++){
   res=await fetch('/draft?id='+id,{method:'POST'});
   if(res.status!==409)break;
   statusText('Waiting for the current task · preview will retry automatically');
   await new Promise(resolve=>setTimeout(resolve,1000));
   if(ticket!==request||current!==id)return;
  }
  if(res.status===409)throw Error('Studio is still busy. Select Edited preview again when processing finishes.');
  if(!res.ok){
   const error=await res.json().catch(()=>null);
   throw Error(error?.error||(res.status===404?'This project is unavailable. Reopen it from Library.':'Preview failed. Check the local server.'));
  }
  const data=await res.json();
  if(ticket!==request)return;
  timeline=data;
  if(versions.value==='live')showLive(source);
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
 if(e.target.id==='exportSize')return;
 if(e.target.closest('#lines,#controls,#font,#color,#shape')){
   refreshLive();
   if(['normalize','denoise','trim','face'].includes(e.target.id))statusText('Save edits to reprocess framing, cuts and audio');
 }
});
