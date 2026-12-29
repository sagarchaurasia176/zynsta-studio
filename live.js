let timeline,activeClips,request=0;
let selectedTrack=null;
function musicLevels(){
 $('#musicLevel').value=$('#musicVolume').value+'%';
 $('#musicTime').value=$('#musicFade').value+' s';
}
function loadMusic(music){
 selectedTrack=music||null;
 $('#musicDetails').hidden=!music;
 $('#musicName').textContent=$('#musicName').title=music?.name||'';
 $('#musicPick').textContent=music?'Replace song':'Add song';
 $('#musicHint').textContent=music?'Loops to fit your edit. Press Play to hear the mix.':'Choose an audio file up to 100 MB.';
 $('#musicVolume').value=music?.volume??12;
 $('#musicFade').value=music?.fade??3;
 $('#musicDuck').checked=music?.duck!==false;
 musicLevels();
}
function readMusic(){
 return selectedTrack&&{...selectedTrack,volume:Number($('#musicVolume').value),
   fade:Number($('#musicFade').value),duck:$('#musicDuck').checked};
}
function changeTrack(music){
 loadMusic(music);
 $('#musicVolume').dispatchEvent(new Event('input',{bubbles:true}));
}
$('#musicPick').onclick=()=>$('#musicFile').click();
$('#musicRemove').onclick=()=>changeTrack(null);
$('#musicVolume').oninput=$('#musicFade').oninput=musicLevels;
$('#musicFile').oninput=e=>e.stopPropagation();
$('#musicFile').onchange=async e=>{
 const file=e.target.files[0],id=current;
 e.target.value='';
 if(!file||!id)return;
 if(!file.size||file.size>100*1024*1024)return statusText('Choose a nonempty audio file up to 100 MB.',true);
 video.pause();draft.pause();
 beginTask('Preparing background music…');
 try{
   const response=await fetch('/music?id='+id+'&name='+encodeURIComponent(file.name),{method:'POST',body:file});
   if(!response.ok)throw Error('Music import unavailable. Restart Studio and reopen the project.');
   const result=await response.json();
   if(result.error)throw Error(result.error);
   if(current!==id)return;
   changeTrack(result.music);
   statusText('Music ready · Press Play to hear the mix');
 }catch(error){statusText(error.message,true)}
 finally{finishTask()}
};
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
 const opts={...timeline.opts,music:readMusic(),look:$('#look').value,intensity:Number($('#intensity').value),aspect:$('#aspect').value,shape:$('#shape').value,color:$('#color').value,font:$('#font').value};
 for(const k in fields)opts[k]=$('#'+k).checked;
 const nodes=$('#lines').querySelectorAll('article span');
 const words=draft.captionWords(take.words.map((w,i)=>({...w,text:nodes[i]?.textContent??w.text})));
 activeClips=opts.trim?timeline.clips:[{from:0,length:Math.ceil(timeline.duration*30)}];
 const initial=words[1]?.timestamp[0]??words[0]?.timestamp[0]??0;
 const focus=pendingPhoto;
 pendingPhoto=null;
 const marker=focus&&draft.imageTrack(readCards(),activeClips).find(x=>x.cue.items[0]===focus.id&&x.cue.at===focus.at);
 const frame=marker?marker.start+Math.min(24,Math.floor(marker.length/2)):Math.round(editedFrame(source??(initial*30+2)));
 const cues=draft.completeCues(manual?readCards().sort((a,b)=>a.at-b.at):timeline.cues,words);
 updateSequence(cues,activeClips,opts);
 draft.show({...timeline,clips:activeClips,words,opts,faces:opts.face?timeline.faces:[],cues,media:'/media?id='+current+'&file='},frame);
 if(marker||source!=null)draft.seek(frame,false);
}
window.liveTime=(frame,total)=>{
 if(versions.value!=='live')return;
 $('#seekBar').value=1000*frame/total;
 $('#clock').textContent=fmt(frame/30)+' / '+fmt(total/30);
 const time=sourceFrame(frame)/30;
 const strip=$('#sceneStrip');
 const active=Array.from(strip.children).find(b=>frame>=+b.dataset.start&&frame<+b.dataset.end);
 const last=strip.querySelector('[aria-current]');
 if(last!==active){
   last?.removeAttribute('aria-current');
   active?.setAttribute('aria-current','true');
 }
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

function updateSequence(cues,clips,opts){
 const classic=opts.look==='classic'||!!timeline.peaks;
 $('#shape').closest('label').hidden=!classic;
 $('#density').hidden=classic;
 $('#sceneSummary').hidden=classic||!cues.length;
 if(classic)return;
 const track=draft.sceneTrack(cues,clips,opts);
 $('#sceneCount').textContent=track.length+' scenes · '+track.filter(s=>s.layout==='canvas').length+' full-screen';
 $('#sceneStrip').replaceChildren(...track.map(s=>{
   const button=document.createElement('button');
   button.dataset.layout=s.layout;
   button.dataset.start=s.start;
   button.dataset.end=s.start+s.length;
   button.title=fmt(s.start/30)+' · '+(s.cue.title||s.cue.type);
   button.setAttribute('aria-label',button.title);
   button.onclick=()=>{
     draft.pause();
     draft.seek(s.start+Math.min(25,Math.floor(s.length/2)),false);
     if(matchMedia('(max-width:900px)').matches)$('#stage').scrollIntoView({block:'nearest'});
   };
   return button;
 }));
}
