document.querySelector('link[rel="icon"]').href='data:image/svg+xml,'+
 encodeURIComponent(document.querySelector('.brand svg').outerHTML);
const glyphs={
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
 const ratio=$('#progress').value/1000, w=wave.clientWidth,h=wave.clientHeight;
 if(!w||!h)return;
 if(wave.width!==2*w||wave.height!==2*h){wave.width=w*2;wave.height=h*2}
 ctx.setTransform(2,0,0,2,0,0);ctx.clearRect(0,0,w,h);
 const peaks=take?.waveform||[];
 for(let x=0;x<w;x+=4){
  const v=peaks[Math.floor(x/w*peaks.length)]||0;
  const size=3+v*(h-10);
  ctx.fillStyle=x<ratio*w?'#c2f970':'#54575d';
  ctx.fillRect(x,(h-size)/2,2.4,size);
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
$('#empty').onclick=()=>$('#file').click();
document.addEventListener('keydown',e=>{
 if(e.code==='Space'&&e.target===document.body&&!loading&&take&&!$('dialog[open]')){
   e.preventDefault();$('#play').click();
 }
});
function follow(index){
 const before=$('#lines .on'),after=index<0?null:$('#lines span[data-index="'+index+'"]')?.closest('article');
 if(before===after)return;
 before?.classList.remove('on');after?.classList.add('on');
 if(after&&!$('#lines').matches(':focus-within,:hover')){
   const a=after.getBoundingClientRect(),b=$('#lines').getBoundingClientRect();
   if(a.top<b.top||a.bottom>b.bottom)$('#lines').scrollTop+=a.top-b.top-b.height*.35;
 }
}
function enableEditor(on){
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
function showTranscript(open){
 transcript.hidden=!open;
 drawerButton.setAttribute('aria-expanded',String(open));
 if(open){
  const active=$('#lines .on');
  if(active)$('#lines').scrollTop=active.offsetTop-$('#lines').offsetTop-$('#lines').clientHeight*.35;
  $('#closeTranscript').focus({preventScroll:true});
 }else drawerButton.focus({preventScroll:true});
}
drawerButton.onclick=()=>showTranscript(transcript.hidden);
$('#closeTranscript').onclick=()=>showTranscript(false);
document.addEventListener('keydown',e=>{
 if(e.key==='Escape'&&!transcript.hidden&&!$('dialog[open]')&&!document.fullscreenElement&&!loading)showTranscript(false);
});

function showExportReady({id,file,saved}){
 const dialog=$('#exportReady'),info=$('#readyInfo'),reveal=$('#revealReady'),save=$('#saveReady');
 const query=new URLSearchParams({id,file});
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
