const panel=$('#motion'),rows=$('#cards');
const types=['overview','typing','split','pieces','stack','context','odds','append','loop','prompt','tokenize','embedding','layers','attention','predict','generate','title','network','flow','tokens','bars','metric','compare','list','terminal'];
let manual=false,selectedImage=null;
function sourceClips(){
 return $('#trim').checked&&(timeline?.clips||take.clips)||[{from:0,length:Math.ceil(take.duration*30)}];
}
function previewImage(row){
 selectedImage=row;
 $('#photoNote').textContent='Click Done to preview the image, then Save edits.';
}
function readCards(){
 return [...rows.children].map(row=>{
   const [sec,style,title,items]=row.querySelectorAll('input,select');
   if(row.dataset.asset)return {at:Number(sec.value),type:'image',title:title.value,items:[row.dataset.asset]};
   return {at:Number(sec.value),type:style.value,title:title.value,items:items.value.split('|').map(s=>s.trim()).filter(Boolean)};
 });
}
function custom(){
 manual=true;dirty=true;$('#save').classList.add('changed');
 $('#planMode').textContent='Custom plan';
}
function addCard({at,type,title,items=[]}){
 const row=document.createElement('div');
 row.className='card';
 row.innerHTML='<input aria-label="Source second" type=number step=0.01 min=0><select aria-label="Animation"></select><input aria-label="Card title" maxlength=54 placeholder="Title"><input aria-label="Steps" placeholder="One | Two | Three"><button aria-label="Remove card">×</button>';
 const [sec,style,name,details]=row.querySelectorAll('input,select');
 sec.value=at;sec.max=take.duration;
 types.forEach(t=>style.add(new Option(t,t)));
 style.value=type;name.value=title;details.value=items.join(' | ');
 if(type==='image'){
   row.dataset.asset=items[0];
   style.replaceChildren(new Option('Image','image'));style.disabled=true;
   name.placeholder='Image description';
   const thumb=document.createElement('img');
   thumb.src='/media?id='+current+'&file='+items[0]+'.webp';thumb.alt='Overlay';
   const preview=document.createElement('button');
   preview.type='button';preview.title='Preview image at this time';
   preview.setAttribute('aria-label','Preview image');
   preview.append(thumb);
   preview.onclick=()=>{previewImage(row);$('#done').click()};
   details.replaceWith(preview);
   sec.addEventListener('input',()=>previewImage(row));
 }
 row.querySelector('[aria-label="Remove card"]').onclick=()=>{row.remove();custom()};
 row.oninput=custom;
 const next=[...rows.children].find(r=>Number(r.firstChild.value)>at);
 rows.insertBefore(row,next||null);
 return row;
}
function loadCards(cues,edited){
 rows.replaceChildren();
 cues.forEach(addCard);
 manual=edited;
 $('#planMode').textContent=manual?'Custom plan':'Automatic · speech cues';
 $('#motionCount').textContent=cues.length;
}
$('#openMotion').onclick=()=>{if(!take)return;
 draft.pause();video.pause();
 selectedImage=null;$('#photoPhrase').value='';
 $('#photoLink').value=$('#photoFile').value=$('#photoLabel').value='';
 $('#photoLink').disabled=false;
 $('#photoNote').textContent='Add at '+sourceSecond()+'s · Use images you own or have permission to use. Labels go to Codex only when planning.';
 panel.showModal()};
$('#done').onclick=()=>{
 if($('#photoLink').value.trim()){insertPhoto(null).then(()=>{if(!$('#photoLink').value.trim())panel.close()});return}
 const photos=readCards().filter(c=>c.type==='image');
 if(photos.some(c=>c.at<0||c.at>=take.duration)||draft.imageTrack(photos,sourceClips()).some(x=>x.length<Math.min(15,Math.ceil(take.duration*30)))){
  $('#photoNote').textContent='Give each image at least half a second of playback before the next image or end. Check trimmed pauses.';
  return;
 }
 panel.close();
};
panel.addEventListener('close',()=>{
 $('#motionCount').textContent=rows.children.length;
 if(selectedImage?.isConnected)pendingPhoto={id:selectedImage.dataset.asset,at:Number(selectedImage.firstChild.value)};
 selectedImage=null;
});
$('#newCard').onclick=()=>{
 addCard({at:sourceSecond(),type:'flow',title:'Process',items:['Input','Output']});
 custom();
};
$('#resetCards').onclick=()=>{
 const photos=readCards().filter(c=>c.type==='image');
 loadCards(photos.length?[...take.automatic,...photos]:[],!!photos.length);
 dirty=true;
 $('#planMode').textContent=photos.length?'Restored automatic diagrams and kept your images.':'Automatic cards will refresh on save';
};
$('#ask').onclick=async()=>{
 if(!confirm('Send the transcript, image labels, timing and creative brief to Codex using your signed-in CLI allowance? No recording is sent.'))return;
 if($('#photoLink').value.trim()){ $('#photoNote').textContent='Click Add image before planning.';return }
 panel.oncancel=e=>e.preventDefault();
 $('#cards').inert=true;
 for(const b of panel.querySelectorAll('button'))b.disabled=true;
 $('#ask').disabled=true;$('#planMode').textContent='Planning…';
 try{
 const texts=Array.from(document.querySelectorAll('article span'),w=>w.textContent);
 const response=await fetch('/suggest?id='+current,{method:'POST',body:JSON.stringify({texts,images:readCards().filter(c=>c.type==='image'),brief:$('#brief').value})});
 const j=await response.json();
 if(j.error)throw Error(j.message);
 if(!j.cues.some(c=>c.type!=='image')){
  $('#planMode').textContent='No matching diagrams found. Your current cards and images are unchanged.';
  return;
 }
 const recent=selectedImage?.dataset.asset;
 loadCards(j.cues,true);custom();
 selectedImage=[...rows.children].find(r=>r.dataset.asset&&(r.dataset.asset===recent||!recent));
 }catch(e){$('#planMode').textContent=e.message}
 finally{panel.oncancel=null;$('#cards').inert=false;for(const b of panel.querySelectorAll('button'))b.disabled=false}
};

function sourceSecond(){
 let t=versions.value==='live'?sourceFrame(draft.frame)/30:video.currentTime;
 if(versions.value&&versions.value!=='live'&&take.clips){
  let frame=Math.round(t*30);
  for(const clip of take.clips){
   if(frame<clip.length){t=(clip.from+frame)/30;break}
   frame-=clip.length;
  }
 }
 return Math.max(0,Math.min(Math.floor((take.duration-.01)*100)/100,Number(t.toFixed(2))));
}
$('#photoBrowse').onclick=()=>$('#photoFile').click();
$('#photoFile').onchange=()=>{if($('#photoFile').files.length)insertPhoto($('#photoFile').files[0])};
$('#photoAdd').onclick=()=>insertPhoto(null);
async function insertPhoto(file){
 if($('#photoAdd').disabled)return;
 const note=$('#photoNote'),link=$('#photoLink').value.trim();
 const phrase=$('#photoPhrase').value.trim();
 let at=sourceSecond();
 const fail=message=>{note.textContent=message;$('#photoFile').value=''};
 if(phrase){
  const words=take.words.map((w,i)=>({...w,text:$('#lines span[data-index="'+i+'"]').textContent}));
  const matches=draft.matchPhrase(words,phrase);
  if(matches.length!==1)return fail(matches.length?'Multiple matches. Add more words or clear the phrase and pause on the right moment.':'No match. Check the transcript or clear the phrase to use the paused time.');
  at=matches[0];
 }
 const clips=sourceClips();
 const track=draft.imageTrack([...readCards(),{type:'image',at}],clips);
 if(track.some(x=>x.length<Math.min(15,Math.ceil(take.duration*30))))return fail('Too close to another image or the end. Choose a different time or phrase.');
 if(!file&&!link){note.textContent='Paste a direct image link or choose a file.';return}
 if(file?.size>10485760){note.textContent='Choose an image under 10 MB.';$('#photoFile').value='';return}
 const buttons=[...panel.querySelectorAll('button')];
 buttons.forEach(b=>b.disabled=true);
 panel.oncancel=e=>e.preventDefault();
 note.textContent='Importing image…';
 $('#photos').setAttribute('aria-busy','true');
 try{
  const res=await fetch('/image?id='+current,{method:'POST',body:file||JSON.stringify({link}),
   headers:{'Content-Type':file?'application/octet-stream':'application/json'}});
  if(!res.ok)throw Error('Image import failed. Check your link or file.');
  const {asset,error}=await res.json();
  if(error)throw Error(error);
  const title=$('#photoLabel').value.trim()||file?.name.replace(/\.[^.]+$/,'').slice(0,54)||'Image';
  previewImage(addCard({at,type:'image',title,items:[asset]}));
  $('#photoPhrase').value='';
  custom();
  $('#photoLink').value=$('#photoLabel').value='';
  note.textContent='Added at '+at+'s. Click Done to preview, then Save edits.';
 }catch(e){note.textContent=e.message}
 finally{
  panel.oncancel=null;buttons.forEach(b=>b.disabled=false);
  $('#photos').removeAttribute('aria-busy');$('#photoFile').value='';
 }
}
