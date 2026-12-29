document.querySelector('link[rel="icon"]').href='data:image/svg+xml,'+
 encodeURIComponent(document.querySelector('.brand svg').outerHTML);
const glyphs={
 camera:'M3 6h12v12H3z M15 10l6-4v12l-6-4z',
 photo:'M3 3h18v18H3z M3 17l5-5 4 4 4-5 5 6 M10 8a2 2 0 1 1-4 0 2 2 0 1 1 4 0',
 captions:'M3 5h18v14H3z M6 11h3m3 0h6M6 15h6m3 0h3',
 audio:'M3 10v4m4-8v12m5-15v18m5-14v10m4-7v4',
 down:'M6 9l6 6 6-6',
 expand:'M3 9V4h5m8 0h5v5m0 6v5h-5m-8 0H3v-5',
 volume:'M3 9h4l5-4v14l-5-4H3z M16 9q3 3 0 6 M19 6q6 6 0 12',
 muted:'M3 9h4l5-4v14l-5-4H3z M16 9l6 6m0-6-6 6',
 folder:'M3 6V5h7l2 3h9v12H3z M3 10h18',plus:'M12 5v14M5 12h14',
 save:'M4 3h13l4 4v14H3V3z M8 3v6h8V3 M7 21v-8h10v8',
 download:'M12 3v12m-5-5 5 5 5-5 M4 15v6h16v-6',export:'M12 16V3m-5 5 5-5 5 5 M4 13v7h16v-7',
 text:'M4 5h16M4 10h12M4 15h16M4 20h10',upload:'M12 17V3m-6 6 6-6 6 6M4 17v4h16v-4',
 sliders:'M3 7h4m4 0h10M3 17h10m4 0h4M11 7a2 2 0 1 1-4 0 2 2 0 1 1 4 0M17 17a2 2 0 1 1-4 0 2 2 0 1 1 4 0',
 layers:'M2 7l10-5 10 5-10 5z M2 12l10 5 10-5M2 17l10 5 10-5',
 back:'M6 5v14M19 5 9 12l10 7z',next:'M18 5v14M5 5l10 7-10 7z',
 play:'M7 4l13 8-13 8z',pause:'M6 4h4v16H6z M14 4h4v16h-4z'
};
const icon=name=>'<svg class="icon" aria-hidden="true" viewBox="0 0 24 24"><path fill="'+(['play','pause'].includes(name)?'currentColor':'none')+'" d="'+glyphs[name]+'"/></svg>';
document.querySelectorAll('[data-icon]').forEach(el=>el.insertAdjacentHTML('afterbegin',icon(el.dataset.icon)));
let loading=0,timer,started;
function showTask(message){
 $('#task').textContent=message;
 const frames=message.match(/(\d+)\/(\d+)/);
 const pct=frames?100*Number(frames[1])/Number(frames[2]):Number(message.match(/(\d+)%/)?.[1]);
 const fill=$('#meter div');
 fill.style.animation=Number.isFinite(pct)?'none':'';
 fill.style.width=Number.isFinite(pct)?Math.min(100,pct)+'%':'';
}
function beginTask(message){
 if(!loading++){
  started=Date.now();$('#loader').hidden=false;
  document.querySelectorAll('header,main,footer').forEach(n=>n.inert=true);
  const tick=()=>$('#elapsed').textContent='On this Mac · '+Math.floor((Date.now()-started)/1000)+'s elapsed';
  tick();timer=setInterval(tick,1000);
 }
 showTask(message);
}
function finishTask(){
 if(--loading>0)return;
 clearInterval(timer);$('#loader').hidden=true;
 document.querySelectorAll('header,main,footer').forEach(n=>n.inert=false);
}
const wave=$('#wave canvas'),ctx=wave.getContext('2d');
function drawWave(){
 const ratio=$('#seekBar').value/1000, w=wave.clientWidth,h=wave.clientHeight;
 if(!w||!h)return;
 if(wave.width!==2*w||wave.height!==2*h){wave.width=w*2;wave.height=h*2}
 ctx.setTransform(2,0,0,2,0,0);ctx.clearRect(0,0,w,h);
 const peaks=take?.waveform||[];
 const trimmed=versions.value==='live'&&activeClips?.length>1;
 const frames=trimmed?activeClips.reduce((sum,c)=>sum+c.length,0):0;
 for(let x=0;x<w;x+=4){
  const position=trimmed?sourceFrame(x/w*frames)/(30*take.duration):x/w;
  const v=peaks[Math.floor(position*peaks.length)]||0;
  const size=3+v*(h-10);
  ctx.fillStyle=x<ratio*w?'#c2f970':'#54575d';
  ctx.fillRect(x,(h-size)/2,2.4,size);
 }
 if(trimmed){
  let boundary=0;
  ctx.fillStyle='#b8a2ff';
  for(let i=0;i<activeClips.length-1;i++){
   boundary+=activeClips[i].length;
   ctx.fillRect(Math.round(w*boundary/frames),0,2,6);
  }
 }
 ctx.fillStyle='#c2f970';ctx.fillRect(ratio*(w-2),0,2,h);
}
new ResizeObserver(drawWave).observe(wave);
const isLive=()=>versions.value==='live';
function playing(on){
 $('#play').innerHTML=icon(on?'pause':'play');
 $('#play').setAttribute('aria-label',on?'Pause':'Play');
}
window.playing=playing;
playing(false);
video.onplay=()=>playing(true);
video.onpause=()=>{if(!isLive())playing(false)};
$('#play').onclick=()=>isLive()?draft.toggle():video.paused?video.play():video.pause();
function skip(seconds){
 if(isLive())draft.seek(draft.frame+seconds*30);
 else if(video.duration)video.currentTime=Math.max(0,Math.min(video.duration,video.currentTime+seconds));
}
$('#back').onclick=()=>skip(-5);$('#next').onclick=()=>skip(5);
$('#pickVideo').onclick=()=>$('#file').click();
document.addEventListener('keydown',e=>{
 if(e.code==='Space'&&e.target===document.body&&!loading&&take&&!$('dialog[open]')){
   e.preventDefault();$('#play').click();
 }
});
function follow(index){
 const before=$('#lines .on'),after=index<0?null:$('#lines span[data-index="'+index+'"]')?.closest('article');
 if(before===after)return;
 before?.classList.remove('on');after?.classList.add('on');
 if(after&&!after.hidden&&!$('#findText').value&&!$('#lines').matches(':focus-within,:hover')){
   const a=after.getBoundingClientRect(),b=$('#lines').getBoundingClientRect();
   if(a.top<b.top||a.bottom>b.bottom)$('#lines').scrollTop+=a.top-b.top-b.height*.35;
 }
}
function enableEditor(on){
 document.body.classList.toggle('welcome',!on);
 for(const node of [$('#controls'),$('.transport'),$('#save'),$('#render'),$('#versions'),$('#wave')])node.inert=!on;
 $('#save').disabled=$('#render').disabled=!on;
}

let muted=false;
function sound(value){
 muted=value;
 video.muted=value;
 draft.mute(value);
 const action=value?'Unmute':'Mute';
 $('#mute').title=action;
 $('#mute').setAttribute('aria-label',action);
 $('#mute').innerHTML=icon(value?'muted':'volume');
}
function resetSound(){sound(false)}
$('#mute').onclick=()=>sound(!muted);
$('#expand').onclick=()=>isLive()?draft.fullscreen():video.requestFullscreen();
$('#source').onvolumechange=()=>{if(!isLive()&&muted!==video.muted)sound(video.muted)};
const speed=$('#speed');
function setSpeed(rate){
 video.defaultPlaybackRate=rate;
 if(video.playbackRate!==rate)video.playbackRate=rate;
 draft.speed(rate);
}
speed.onchange=()=>setSpeed(Number(speed.value));
video.onratechange=()=>{
 if(isLive()||video.playbackRate===Number(speed.value))return;
 const rate=video.playbackRate;
 if(![...speed.options].some(o=>Number(o.value)===rate))speed.add(new Option(rate+'×',rate));
 speed.value=String(rate);
 setSpeed(rate);
};

const transcript=$('#textPanel'),drawerButton=$('#toggleTranscript');
const toolsPanel=$('#settings'),toolsButton=$('#toggleTools');
const narrow=matchMedia('(max-width:900px)');
function showTools(open,focus=true){
 if(open&&narrow.matches&&!transcript.hidden)showTranscript(false);
 toolsPanel.hidden=!open;
 toolsButton.setAttribute('aria-expanded',String(open));
 if(focus)(open?$('#closeTools'):toolsButton).focus({preventScroll:true});
}
toolsButton.onclick=()=>showTools(toolsPanel.hidden);
$('#closeTools').onclick=()=>showTools(false);
narrow.onchange=()=>{if(narrow.matches&&!transcript.hidden)showTools(false,false)};
function showTranscript(open){
 if(open&&narrow.matches)showTools(false,false);
 transcript.hidden=!open;
 drawerButton.setAttribute('aria-expanded',String(open));
 if(open){
  const active=$('#lines article.on:not([hidden])');
  if(active)$('#lines').scrollTop=active.offsetTop-$('#lines').offsetTop-$('#lines').clientHeight*.35;
  $('#closeTranscript').focus({preventScroll:true});
 }else drawerButton.focus({preventScroll:true});
}
drawerButton.onclick=()=>showTranscript(transcript.hidden);
$('#closeTranscript').onclick=()=>showTranscript(false);
document.addEventListener('keydown',e=>{
 if(e.key!=='Escape'||$('dialog[open]')||document.fullscreenElement||loading)return;
 if(!toolsPanel.hidden&&(transcript.hidden||toolsPanel.contains(e.target)))showTools(false);
 else if(!transcript.hidden)showTranscript(false);
});

let coverFrame=null;
function updateCover(file){
 const automatic=coverFrame===null;
 $('#autoCover').setAttribute('aria-pressed',String(automatic));
 $('#pickCover').setAttribute('aria-pressed',String(!automatic));
 $('#pickCover').disabled=!isLive();
 $('#coverMode').textContent=!isLive()?'Choose a frame in Edited preview':automatic?'A clear frame is picked on export':'Selected at '+fmt(coverFrame/30)+' · frame '+coverFrame;
 $('#viewCover').hidden=!file;
 $('#viewCover').textContent=isLive()||!versions.value?'Last exported thumbnail':'View exported thumbnail';
 $('#viewCover').onclick=()=>{
  const url='/thumbnail?'+new URLSearchParams({id:current,file});
  const img=$('#coverLarge');
  video.pause();draft.pause();
  img.hidden=true;$('#getCover').hidden=true;
  $('#coverStatus').textContent='Loading thumbnail…';
  img.onload=()=>{
   img.hidden=false;$('#getCover').hidden=false;
   $('#coverStatus').textContent=img.naturalWidth+' × '+img.naturalHeight+' · JPEG';
  };
  img.onerror=()=>$('#coverStatus').textContent='Thumbnail unavailable. Try exporting again.';
  img.src=url;$('#getCover').href=url+'&download=1';
  $('#coverDialog').showModal();
 };
}
$('#closeCover').onclick=()=>$('#coverDialog').close();
function selectCover(frame){
 coverFrame=frame;
 dirty=true;$('#save').classList.add('changed');
 updateCover(isLive()||!versions.value?take.outputs[0]:versions.value);
}
$('#autoCover').onclick=()=>selectCover(null);
$('#pickCover').onclick=()=>{
 draft.pause();
 selectCover(draft.frame);
 statusText('Thumbnail selected · Export MP4 to include it');
};
function showExportReady({id,file,saved,jpg,embedded}){
 const dialog=$('#exportReady'),info=$('#readyInfo'),reveal=$('#revealReady'),save=$('#saveReady');
 const query=new URLSearchParams({id,file});
 const cover='/thumbnail?'+query;
 $('#coverSmall').hidden=false;
 $('#coverSmall').onerror=()=>$('#coverSmall').hidden=true;
 $('#coverSmall').src=cover;
 $('#saveCover').href=cover+'&download=1';
 $('#thumbInfo').textContent=(embedded?'Embedded in MP4. ':'Separate image only. ')+(jpg?'JPEG saved to Downloads.':'Download the JPEG below.');
 save.href='/download?'+query;
 save.download=file.replace('preview-','Zynsta-');
 save.hidden=!!saved;
 reveal.hidden=!saved;
 reveal.disabled=false;
 info.textContent=saved?'Saved to Downloads as '+saved+'. Opening Finder…':
   'Your MP4 is in the project. The automatic copy to Downloads failed. Download it here.';
 const openFolder=async()=>{
   clearTimeout(autoOpen);
   reveal.disabled=true;
   try{
     const response=await fetch('/reveal?'+query,{method:'POST'});
     if(!(await response.json()).ok)throw Error();
     info.textContent='Saved to Downloads as '+saved;
   }catch{
     info.textContent='Finder could not open. Check Downloads for '+saved+' or download a copy.';
     reveal.hidden=true;save.hidden=false;
   }finally{reveal.disabled=false}
 };
 const autoOpen=saved?setTimeout(openFolder,1400):null;
 dialog.onclose=()=>clearTimeout(autoOpen);
 reveal.onclick=openFolder;
 $('#closeReady').onclick=()=>dialog.close();
 dialog.showModal();
}

// Collapse tools without unmounting their inputs or losing edits.
for(const [id,glyph] of Object.entries({visual:'camera',coverGroup:'photo',motionGroup:'layers',captionsGroup:'captions',musicGroup:'audio',audioGroup:'audio'})){
 const heading=$('#'+id+' h3'),button=document.createElement('button');
 button.innerHTML=icon(glyph)+heading.textContent+icon('down');
 button.setAttribute('aria-expanded','true');
 button.onclick=()=>button.setAttribute('aria-expanded',String(!heading.parentElement.classList.toggle('folded')));
 heading.replaceChildren(button);
}
$('#quickImage').onclick=()=>{
 $('#openMotion').click();
 $('#motion').scrollTop=0;
 $('#photoLabel').focus();
};
for(const [name,value] of Object.entries({Lime:'#c2f970',Gold:'#ffdf35',Sky:'#76baff',Lilac:'#b99aff',Coral:'#ff897c'})){
 const swatch=document.createElement('button');
 swatch.title=name;
 swatch.setAttribute('aria-label',name+' accent');
 swatch.style.backgroundColor=value;
 swatch.value=value;
 swatch.onclick=()=>{
  $('#color').value=value;
  $('#color').dispatchEvent(new Event('input',{bubbles:true}));
 };
 $('#swatches').append(swatch);
}
function updateSwatches(){
 for(const button of $('#swatches').children)button.setAttribute('aria-pressed',String(button.value===$('#color').value));
}
$('#color').addEventListener('input',updateSwatches);
const findText=$('#findText');
findText.oninput=()=>{
 const query=findText.value.toLowerCase().trim();
 let count=0;
 for(const row of $('#lines').children){
  row.hidden=!row.lastElementChild.textContent.toLowerCase().includes(query);
  if(!row.hidden)count++;
 }
 $('#findCount').textContent=query?(count?count+(count===1?' line':' lines'):'No matches'):'';
 updateCorrection();
 $('#lines').scrollTop=0;
};
findText.onkeydown=e=>{
 if(e.key==='Enter')$('#lines article:not([hidden]) time')?.click();
 if(e.key==='Escape'&&findText.value){
  e.stopPropagation();e.preventDefault();findText.value='';findText.oninput();
 }
};
const hint=$('#hoverTime');
function hoverPhrase(seconds){
 if(!take||(!isLive()&&versions.value))return '';
 const time=isLive()?sourceFrame(Math.floor(seconds*30))/30:seconds;
 const words=take.words;
 const i=words.findIndex(w=>w.timestamp[0]!=null&&(w.timestamp[1]??w.timestamp[0]+.35)>=time);
 if(i<0||words[i].timestamp[0]-time>.55)return '';
 const node=$('#lines span[data-index="'+i+'"]');
 return node?.parentElement.textContent.trim()||'';
}
$('#wave').onpointermove=e=>{
 const box=wave.getBoundingClientRect();
 const duration=isLive()?activeClips?.reduce((n,c)=>n+c.length,0)/30:video.duration;
 if(!duration)return;
 const x=Math.min(box.width,Math.max(0,e.clientX-box.left));
 const seconds=duration*x/box.width;
 const phrase=hoverPhrase(seconds);
 const stamp=document.createElement('strong');
 stamp.textContent=fmt(seconds);
 hint.replaceChildren(stamp);
 if(phrase){
  const line=document.createElement('span');
  line.textContent=phrase;
  hint.append(line);
 }
 hint.hidden=false;
 const half=hint.offsetWidth/2;
 hint.style.left=Math.max(half+8-box.left,Math.min(innerWidth-half-8-box.left,x))+'px';
};
$('#wave').onpointerleave=$('#wave').onpointerup=()=>hint.hidden=true;
document.addEventListener('keydown',e=>{
 if(loading||!take||$('dialog[open]'))return;
 if((e.metaKey||e.ctrlKey)&&e.key.toLowerCase()==='s'){
  e.preventDefault();$('#save').click();
  return;
 }
 if(e.target.isContentEditable||e.target.matches('input,select,textarea'))return;
 if(e.key.toLowerCase()==='b'&&!e.metaKey&&!e.ctrlKey&&!e.altKey&&!e.repeat&&(isLive()||!versions.value)){
  e.preventDefault();
  versions.value=isLive()?'':'live';
  versions.onchange();
 }else if(e.key==='/'&&!e.metaKey&&!e.ctrlKey&&!e.altKey){
  e.preventDefault();
  showTranscript(true);
  findText.focus();
  findText.select();
 }else if(e.target===document.body&&['ArrowLeft','ArrowRight'].includes(e.key)){
  e.preventDefault();skip(e.key==='ArrowLeft'?-5:5);
 }
});

// Keep the original word nodes and timestamps intact during bulk corrections.
let lastCorrection=[];
function resetCorrections(){
 lastCorrection=[];
 $('#undoReplace').hidden=true;
 $('#replaceText').value='';
 findText.value='';
 $('#findCount').textContent='';
 $('#correction').hidden=true;
}
function matchesForCorrection(){
 const query=findText.value.trim();
 if(!query||/\s/.test(query))return [];
 const escaped=query.replace(/[.*+?^${}()|[\]\\]/g,'\\$&');
 const pattern=new RegExp('(?<![\\p{L}\\p{M}\\p{N}_])'+escaped+'(?![\\p{L}\\p{M}\\p{N}_])','giu');
 const replacement=$('#replaceText').value.trim();
 const edits=[];
 for(const node of document.querySelectorAll('#lines span[data-index]')){
  const before=node.textContent;
  const after=before.replace(pattern,()=>replacement);
  if(before!==after)edits.push({node,before,after});
 }
 return edits;
}
function updateCorrection(){
 const query=findText.value.trim();
 $('#correction').hidden=!query||/\s/.test(query);
 const count=matchesForCorrection().length;
 $('#replaceAll').disabled=!count||!$('#replaceText').value.trim();
 $('#replaceAll').textContent=count?'Replace all ('+count+')':'Replace';
}
$('#replaceText').oninput=updateCorrection;
function applyCorrection(undo){
 const changes=undo?lastCorrection:matchesForCorrection();
 if(!changes.length||(!undo&&!$('#replaceText').value.trim()))return;
 for(const {node,before,after} of changes){
  if(node.textContent===(undo?after:before))node.textContent=undo?before:after;
 }
 lastCorrection=undo?[]:changes;
 $('#undoReplace').hidden=undo;
 $('#replaceText').value='';
 findText.value='';
 findText.oninput();
 $('#lines').dispatchEvent(new Event('input',{bubbles:true}));
 statusText(undo?'Replacement undone':'Transcript updated · Save edits to keep changes');
}
$('#replaceAll').onclick=()=>applyCorrection(false);
$('#undoReplace').onclick=()=>applyCorrection(true);
$('#lines').addEventListener('input',updateCorrection);

function subtitleTime(seconds){
 return new Date(Math.round(seconds*1000)).toISOString().slice(11,23).replace('.',',');
}
// Use the same phrase boundaries as the player and exported video.
function subtitleFile(words,clips,fps){
 const rows=[];
 let offset=0,index=0,previous=null;
 for(const clip of clips){
  const first=Math.round(offset*fps/30);
  offset+=clip.length;
  const limit=Math.round(offset*fps/30);
  for(let frame=first;frame<limit;frame++){
   const time=clip.from/30+(frame-first)/fps;
   while(index+1<words.length&&words[index+1].timestamp[0]<=time)index++;
   const word=words[index];
   if(!word)break;
   const [start,end]=word.timestamp;
   if(start==null||time<start||time>=(end??start+.35)+.16){previous=null;continue}
   const key=word.phrase==null?'w'+Math.floor(index/4):'p'+word.phrase;
   if(previous?.key!==key){
    const base=index-index%4;
    const group=word.phrase==null?words.slice(base,base+4):words.filter(w=>w.phrase===word.phrase);
    const text=group.map(w=>w.text.trim()).join(' ').replace(/\s+/g,' ').trim();
    previous={key,start:frame/fps,text};
    if(text)rows.push(previous);
   }
   previous.end=(frame+1)/fps;
  }
 }
 return rows.map((r,i)=>[i+1,subtitleTime(r.start)+' --> '+subtitleTime(r.end),r.text,''].join('\n')).join('\n');
}
function downloadTranscript(srt){
 if(!take)return;
 const nodes=document.querySelectorAll('#lines span[data-index]');
 const words=take.words.map((w,i)=>({...w,text:nodes[i].textContent}));
 const trim=$('#trim').checked;
 if(srt&&trim&&(!take.settings.trim||!take.clips?.length)){
  statusText('Save edits to calculate caption timing first');
  return;
 }
 const clips=trim?take.clips:[{from:0,length:Math.ceil(take.duration*30)}];
 const content=srt?subtitleFile(draft.captionWords(words),clips,$('#exportSize').value==='720'?15:30):
  words.map(w=>w.text.trim()).filter(Boolean).join(' ');
 if(!content)return statusText('No transcript to download');
 const link=document.createElement('a');
 link.href=URL.createObjectURL(new Blob([content],{type:'text/plain;charset=utf-8'}));
 link.download=current+(srt?'.srt':'.txt');
 link.click();
 setTimeout(()=>URL.revokeObjectURL(link.href),30000);
}
$('#getText').onclick=()=>downloadTranscript(false);
$('#getSrt').onclick=()=>downloadTranscript(true);

window.addEventListener('beforeunload',event=>{
 if(!dirty)return;
 event.preventDefault();
 event.returnValue=true;
});
