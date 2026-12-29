const panel=$('#motion'),rows=$('#cards');
const types=['upload','download','search','editing','overview','typing','split','pieces','stack','context','odds','append','loop','prompt','tokenize','embedding','layers','attention','predict','generate','title','network','flow','tokens','bars','metric','compare','list','terminal'];
let manual=false,selectedImage=null;
function sourceClips(){
 return $('#trim').checked&&(timeline?.clips||take.clips)||[{from:0,length:Math.ceil(take.duration*30)}];
}
function previewImage(row){
 selectedImage=row;
 $('#photoNote').textContent='Click Done to preview the image, then Save edits.';
}
function readCard(row){
 const [sec,style,title,items]=row.querySelectorAll('input,select:not(.composition)');
 const layout=row.querySelector('.composition').value;
 const cue={...(layout?{layout}:{}),at:Number(sec.value),type:style.value,title:title.value,
   items:row.dataset.asset?[row.dataset.asset]:items.value.split('|').map(s=>s.trim()).filter(Boolean)};
 if(title.hasAttribute('data-auto'))cue.autoTitle=true;
 if(items?.hasAttribute('data-auto'))cue.autoItems=true;
 return cue;
}
function readCards(){return [...rows.children].map(readCard)}
function refreshSpeech(){
 if(!take)return;
 const nodes=$('#lines').querySelectorAll('article span');
 const words=take.words.map((w,i)=>({...w,text:nodes[i]?.textContent??w.text}));
 const cards=[...rows.children].map(row=>({row,cue:readCard(row)})).sort((a,b)=>a.cue.at-b.cue.at);
 for(const [i,{row,cue}] of cards.entries()){
   const {card,description}=draft.speechCard(cue,words,cards[i+1]?.cue.at);
   const [,,title,items]=row.querySelectorAll('input,select:not(.composition)');
   if(card.autoTitle){
     title.value=card.title;
     title.dataset.auto='';
   }
   if(items&&card.autoItems){
     items.value=card.items.join(' | ');
     items.dataset.auto='';
   }
   if(items){
     items.disabled=!card.items.length&&!['terminal','tokens','flow','compare','list'].includes(card.type);
     items.placeholder=items.disabled?'No steps needed':'Optional · separate with |';
   }
   row.querySelector('.speechLine span').textContent=description||'No speech at this time';
 }
}
$('#motionCaptions').onchange=e=>{
 $('#captions').checked=e.target.checked;
 $('#captions').dispatchEvent(new Event('input',{bubbles:true}));
};
function custom(){
 manual=true;dirty=true;$('#save').classList.add('changed');
 $('#planMode').textContent='Subtitles follow your transcript';
}
function addCard({at,type,title,items=[],autoTitle,autoItems,layout}){
 const row=document.createElement('div');
 row.className='card';
 row.innerHTML='<input aria-label="Source second" type=number step=0.01 min=0><select aria-label="Animation"></select><input aria-label="Card title" maxlength=54 placeholder="No matching phrase"><input aria-label="Steps" placeholder="Optional"><button aria-label="Remove card">×</button><div class="speechLine"><b>Subtitle</b><span></span></div>';
 const [sec,style,name,details]=row.querySelectorAll('input,select:not(.composition)');
 sec.value=at;sec.max=take.duration;
 [...types,...draft.lessons].forEach(t=>style.add(new Option(t,t)));
 const composition=document.createElement('select');
 composition.className='composition';
 composition.setAttribute('aria-label','Scene layout');
 for(const [value,label] of Object.entries({'':'Automatic',split:'Art above',presenterTop:'Speaker above',canvas:'Full graphic'}))composition.add(new Option(label,value));
 composition.value=layout||'';
 row.querySelector('.speechLine').append(composition);
 style.value=type;name.value=title;details.value=items.join(' | ');
 if(autoTitle)name.dataset.auto='';
 if(autoItems)details.dataset.auto='';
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
 row.querySelector('[aria-label="Remove card"]').onclick=()=>{row.remove();custom();refreshSpeech()};
 row.oninput=e=>{
   if(e.target===name||e.target===details)delete e.target.dataset.auto;
   else refreshSpeech();
   custom();
 };
 row.onchange=refreshSpeech;
 const next=[...rows.children].find(r=>Number(r.firstChild.value)>at);
 rows.insertBefore(row,next||null);
 return row;
}
function loadCards(cues,edited){
 rows.replaceChildren();
 cues.forEach(addCard);
 refreshSpeech();
 manual=edited;
 $('#planMode').textContent='Subtitles follow your transcript';
 $('#motionCount').textContent=cues.length;
}
$('#openMotion').onclick=()=>{if(!take)return;
 if(storyboard?.id!==current){storyboard=null;$("#storyResults").hidden=true;storyStatus("")}
 draft.pause();video.pause();
 selectedImage=null;$('#photoPhrase').value='';
 $('#photoLink').value=$('#photoFile').value=$('#photoLabel').value='';
 $('#photoLink').disabled=false;
 $('#photoNote').textContent='Add at '+sourceSecond()+'s · Use images you own or have permission to use. Labels go to Codex only when planning.';
 $('#motionCaptions').checked=$('#captions').checked;
 refreshSpeech();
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
 addCard({at:sourceSecond(),type:'list',title:'',items:[]});
 refreshSpeech();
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
  refreshSpeech();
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

// Keep proposed assets separate from the editable timeline until Apply.
let storyboard;
const storyStatus=message=>$('#storyStatus').textContent=message;
const storyText=()=>Array.from(document.querySelectorAll('#lines article span'),w=>w.textContent);
async function storyTask(message,action){
 panel.oncancel=e=>e.preventDefault();
 for(const child of panel.children)child.inert=true;
 storyStatus(message);
 try{await action()}
 catch(e){storyStatus(e.message)}
 finally{
   panel.oncancel=null;
   for(const child of panel.children)child.inert=false;
 }
}
async function storyPost(route,payload){
 const file=payload instanceof File;
 const response=await fetch('/'+route+'?id='+current,{method:'POST',
   headers:{'Content-Type':file?'application/octet-stream':'application/json'},
   body:file?payload:JSON.stringify(payload)});
 if(!response.ok)throw Error('Editor unavailable. Retry when processing finishes.');
 const result=await response.json();
 if(result.error)throw Error(result.message||result.error);
 return result;
}
function drawStory(){
 const {shots,diagrams}=storyboard;
 $('#storyResults').hidden=false;
 $('#fillShots').hidden=!shots.some(s=>!s.photo);
 $('#shots').replaceChildren();
 for(const shot of shots){
   const row=document.createElement('div');
   const label=document.createElement('label');
   label.textContent=shot.at.toFixed(1)+'s · “'+shot.phrase+'”';
   const input=document.createElement('input');
   input.value=shot.query;input.maxLength=54;
   input.oninput=()=>shot.query=input.value;
   label.append(input);row.append(label);
   const button=(name,click)=>{
     const b=document.createElement('button');
     b.textContent=name;b.onclick=click;row.append(b);
   };
   if(shot.photo){
     const img=document.createElement('img');
     img.src='/media?id='+current+'&file='+shot.photo.asset+'.webp';
     img.alt=shot.query;row.append(img);
     if(shot.photo.source){
       const a=document.createElement('a');
       a.href=shot.photo.source;a.target='_blank';a.rel='noopener noreferrer';
       a.textContent=shot.photo.license.toUpperCase()+' ↗';row.append(a);
     }
   }
   const picker=document.createElement('input');
   picker.type='file';picker.accept='image/jpeg,image/png,image/webp';picker.hidden=true;
   picker.onchange=()=>{
     const file=picker.files[0];
     if(file)storyTask('Importing…',async()=>{
       if(file.size>10485760)throw Error('Choose an image under 10 MB.');
       shot.photo=await storyPost('image',file);drawStory();
     });
   };
   row.append(picker);
   button('Upload',()=>picker.click());
   button(shot.photo?'Replace online':'Find online',()=>fillStory([shot]));
   button('Skip',()=>{storyboard.shots=shots.filter(s=>s!==shot);drawStory()});
   $('#shots').append(row);
 }
 storyStatus(diagrams.length+' diagrams · '+shots.filter(s=>s.photo).length+' of '+shots.length+
   ' photos ready. Apply enables captions, face framing and graphics. Empty slots are skipped.');
}
function fillStory(slots){
 if(slots.some(s=>!s.query.trim()))return storyStatus('Enter a search term for each image.');
 if(!confirm('Search Openverse and download images for these terms?\n\n'+slots.map(s=>s.query).join('\n')))return;
 storyTask('Searching…',async()=>{
   let failed=0;
   for(const shot of slots){
     storyStatus('Finding '+shot.query+'…');
     try{
       shot.photo=await storyPost('find-photo',{query:shot.query,skip:storyboard.used});
       storyboard.used.push(shot.photo.id);
     }catch{failed++}
   }
   drawStory();
   if(failed)storyStatus(failed+' searches failed. Previous selections kept. Edit the terms or upload your own images.');
 });
}
$('#fillShots').onclick=()=>fillStory(storyboard.shots.filter(s=>!s.photo));
$('#storyPlan').onclick=()=>{
 if(!confirm('Send transcript, timing, image labels and direction to your signed-in Codex CLI? No video or photos are sent.'))return;
 storyTask('Reading the transcript and planning scenes…',async()=>{
   const texts=storyText();
   const images=readCards().filter(c=>c.type==='image');
   const result=await storyPost('suggest',{storyboard:true,texts,images,brief:$('#brief').value});
   const diagrams=result.cues.filter(c=>c.type!=='image');
   storyboard={id:current,texts,diagrams,shots:result.shots,used:[]};
   drawStory();
   if(!result.shots.length)storyStatus(diagrams.length+' diagrams. No concrete photo matches found. Existing images will stay in place.');
 });
};
$('#applyStory').onclick=()=>{
 if(current!==storyboard.id||JSON.stringify(storyText())!==JSON.stringify(storyboard.texts))
   return storyStatus('Transcript changed. Build the storyboard again.');
 const existing=readCards();
 const added=storyboard.shots.filter(s=>s.photo).map(s=>({at:s.at,type:'image',title:s.query,items:[s.photo.asset]}));
 const photos=[...existing.filter(c=>c.type==='image'),...added];
 const track=draft.imageTrack(photos,sourceClips());
 if(track.some(x=>x.length<15))return storyStatus('Images overlap after trimming. Skip the conflicting slot or move the existing image.');
 if(manual&&storyboard.diagrams.length&&existing.some(c=>c.type!=='image')&&!confirm('Replace custom diagrams with the new plan? Existing photos will stay.'))return;
 const diagrams=storyboard.diagrams.length?storyboard.diagrams:existing.filter(c=>c.type!=='image');
 const cues=[...photos,...diagrams].sort((a,b)=>a.at-b.at);
 if(cues.length>150)return storyStatus('Reduce the plan to 150 cards before applying.');
 for(const key of ['captions','face','graphics'])$('#'+key).checked=true;
 loadCards(cues,true);custom();
 selectedImage=[...rows.children].find(row=>row.dataset.asset===added[0]?.items[0]&&row.dataset.asset);
 storyboard=null;$('#storyResults').hidden=true;
 storyStatus('Draft applied. Click Done to preview, then Save edits.');
};

// One entry point for both an incoming recording and the current project.
const autoDialog=$('#autoDialog');
const autoEnabled=()=>localStorage.getItem('zynsta.autoEdit')==='yes';
let incoming=null,batchFiles=[],batchURLs=[],assetNames=new Map(),failedImports=[];
const importWithEdit=(file,files)=>run('/upload?name='+encodeURIComponent(file.name),file,files);
function clearBatchURLs(){
 batchURLs.forEach(url=>URL.revokeObjectURL(url));
 batchURLs=[];
}
function addBatchFiles(files){
 const rejected=[];
 for(const file of files){
   if(batchFiles.length>=16||!/^image\/(jpeg|png|webp)$/.test(file.type)||!file.size||file.size>10485760){
     rejected.push(file.name);continue;
   }
   if(!batchFiles.includes(file))batchFiles.push(file);
 }
 $('#batchError').hidden=!rejected.length;
 $('#batchError').textContent='Skipped '+rejected.join(', ')+'. Check file type, size or count.';
 clearBatchURLs();
 $('#batchGrid').replaceChildren();
 batchFiles.forEach((file,i)=>{
   const tile=document.createElement('button'),img=document.createElement('img'),x=document.createElement('span');
   img.src=URL.createObjectURL(file);batchURLs.push(img.src);img.alt=file.name;
   x.textContent='×';tile.title='Remove '+file.name;tile.setAttribute('aria-label',tile.title);
   tile.append(img,x);tile.onclick=()=>{batchFiles.splice(i,1);addBatchFiles([])};
   $('#batchGrid').append(tile);
 });
 $('#localImport').hidden=!!batchFiles.length;
}
function rememberedDirection(){
 let values;
 try{values=JSON.parse(localStorage.getItem('zynsta.direction'))}catch{}
 return {look:'technical',intensity:3,captions:true,face:true,trim:true,...values,files:[],local:false};
}
function openAutoDialog(file=null,files=[]){
 video.pause();draft.pause();incoming=file;batchFiles=[];
 const preset=rememberedDirection();
 const style=!file&&$('#look').value!=='classic'?$('#look').value:preset.look;
 for(const radio of document.querySelectorAll('[name=lookChoice]'))radio.checked=radio.value===style;
 $('#generateIntensity').value=file?preset.intensity:$('#intensity').value;
 $('#generateCaptions').checked=preset.captions;
 $('#generateTrim').checked=file?preset.trim:$('#trim').checked;
 $('#generateFace').checked=file?preset.face:$('#face').checked;
 $('#autoDescription').textContent=file?
   'Create captions, clean up audio, trim long pauses and animate your narration. Photos are placed by what they show.':
   'Generate and save a new scene sequence from the transcript. This replaces diagrams and keeps your timed photos.';
 $('#autoRemember').checked=!!file||autoEnabled();
 addBatchFiles(files);
 autoDialog.showModal();
}
$('#autoButton').onclick=()=>openAutoDialog();
$('#autoMotion').onclick=()=>{
 panel.close();
 openAutoDialog();
};
$('#addBatch').onclick=()=>$('#batchFiles').click();
$('#batchFiles').onchange=e=>{addBatchFiles(e.target.files);e.target.value=''};
$('#autoCancel').onclick=()=>autoDialog.close();
autoDialog.onclose=()=>{clearBatchURLs();batchFiles=[];incoming=null};
function generateDirection(local){
 const file=incoming;
 const direction={look:$('[name=lookChoice]:checked').value,intensity:Number($('#generateIntensity').value),
   captions:$('#generateCaptions').checked,trim:$('#generateTrim').checked,face:$('#generateFace').checked};
 if(!local){
   localStorage.setItem('zynsta.autoEdit',$('#autoRemember').checked?'yes':'no');
   localStorage.setItem('zynsta.direction',JSON.stringify(direction));
 }
 const batch={...direction,files:batchFiles.slice(),local};
 autoDialog.close();
 if(file)importWithEdit(file,batch);
 else applyAutoEdit(batch);
}
$('#localImport').onclick=()=>generateDirection(true);
$('#autoStart').onclick=()=>generateDirection(false);
async function applyAutoEdit({files,local,look,intensity,captions,face,trim}){
 beginTask('Preparing auto edit…');
 assetNames=new Map();failedImports=[];
 try{
   const capabilities=await fetch('/capabilities');
   if(!capabilities.ok||!(await capabilities.json()).director)
     throw Error('Restart the Zynsta server to load Auto edit, then refresh this tab.');
   for(const [i,file] of files.entries()){
     showTask('Preparing image '+(i+1)+'/'+files.length);
     try{
       const {asset}=await storyPost('image',file);
       assetNames.set(asset,file.name);
     }catch(error){
       if(!error.message.startsWith('Choose')&&!error.message.startsWith('Use a direct'))throw error;
       failedImports.push(file.name);
     }
   }
   $('#look').value=look;$('#intensity').value=intensity;
   $('#captions').checked=captions;$('#face').checked=face;$('#trim').checked=trim;
   if(await edit('auto',[...assetNames.keys()],local)){
     storyboard=null;$('#storyResults').hidden=true;
   }
 }catch(error){
   statusText(error.message,true);$('#autoReport').textContent='Auto edit stopped. '+error.message;
 }finally{finishTask()}
}
function showAutoReport({diagrams,placed,unused,fallback}){
 const label=fallback?'Codex unavailable. Used local motion. ':'Auto edit saved. ';
 $('#autoReport').textContent=label+diagrams+' animations · '+placed+' new photos'+
    (unused.length?' · Unused: '+unused.map(id=>assetNames.get(id)).join(', '):'')+
    (failedImports.length?' · Could not read: '+failedImports.join(', '):'');
}
