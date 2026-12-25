const panel=$('#motion'),rows=$('#cards');
const types=['overview','typing','split','pieces','stack','context','odds','append','loop','prompt','tokenize','embedding','layers','attention','predict','generate','title','network','flow','tokens','bars','metric','compare','list','terminal'];
let manual=false;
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
   details.replaceWith(thumb);
 }
 row.querySelector('button').onclick=()=>{row.remove();custom()};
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
 $('#photoLink').value=$('#photoFile').value=$('#photoLabel').value='';
 $('#photoLink').disabled=false;
 $('#photoNote').textContent='Add at '+sourceSecond()+'s · Use images you own or have permission to use. Labels go to Codex only when planning.';
 panel.showModal()};
$('#done').onclick=()=>{panel.close();$('#motionCount').textContent=rows.children.length};
$('#newCard').onclick=()=>{
 addCard({at:sourceSecond(),type:'flow',title:'Process',items:['Input','Output']});
 custom();
};
$('#resetCards').onclick=()=>{loadCards([],false);dirty=true;$('#planMode').textContent='Automatic cards will refresh on save'};
$('#ask').onclick=async()=>{
 if(!confirm('Send the transcript, image labels, timing and creative brief to Codex using your signed-in CLI allowance? No recording is sent.'))return;
 $('#ask').disabled=true;$('#planMode').textContent='Planning…';
 try{
 const texts=Array.from(document.querySelectorAll('article span'),w=>w.textContent);
 const response=await fetch('/suggest?id='+current,{method:'POST',body:JSON.stringify({texts,images:readCards().filter(c=>c.type==='image'),brief:$('#brief').value})});
 const j=await response.json();
 if(j.error)throw Error(j.message);
 loadCards(j.cues,true);custom();
 }catch(e){$('#planMode').textContent=e.message}
 finally{$('#ask').disabled=false}
};

function sourceSecond(){
 const t=versions.value==='live'?sourceFrame(draft.frame)/30:versions.value?0:video.currentTime;
 return Math.max(0,Math.min(Math.floor((take.duration-.01)*100)/100,Number(t.toFixed(2))));
}
$('#photoBrowse').onclick=()=>$('#photoFile').click();
$('#photoFile').onchange=()=>{if($('#photoFile').files.length)insertPhoto($('#photoFile').files[0])};
$('#photoAdd').onclick=()=>insertPhoto(null);
async function insertPhoto(file){
 const note=$('#photoNote'),link=$('#photoLink').value.trim(),at=sourceSecond();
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
  addCard({at,type:'image',title,items:[asset]});
  custom();$('#graphics').checked=true;
  $('#photoLink').value=$('#photoLabel').value='';
  note.textContent='Added at '+at+'s. Edit the start time below or ask Codex to place it. Click Done, then Save edits.';
 }catch(e){note.textContent=e.message}
 finally{
  panel.oncancel=null;buttons.forEach(b=>b.disabled=false);
  $('#photos').removeAttribute('aria-busy');$('#photoFile').value='';
 }
}
