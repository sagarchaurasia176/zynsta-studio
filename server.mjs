import {importMusic,musicSettings,isMusic} from './music.mjs';
import {looks} from './src/sequence.mjs';
import {completeCues} from './src/speech.mjs';
import {remember as save} from './render-cache.mjs';
import {canvasSize} from './src/render-timing.mjs';
import {thumbnail} from './thumbnail.mjs';
import {previewRemoval,confirmRemoval} from './trash.mjs';
import {saveThumbnail,downloadName,saveDownload,revealDownload} from './download.mjs';
import {buildSync} from 'esbuild';
buildSync({entryPoints:['src/player.jsx'],bundle:true,minify:true,define:{'process.env.NODE_ENV':'"production"'},outfile:'.cache/player.js'});
import {extract,storeZip,discard} from './archive.mjs';
import {autoCues,validCues} from './director.mjs';
import {suggest} from './suggest.mjs';
import {unlinkSync,mkdirSync} from 'node:fs';
mkdirSync('input',{recursive:true});
mkdirSync('projects',{recursive:true});
mkdirSync('.cache',{recursive:true});
import {createServer} from 'node:http';
import {createReadStream,existsSync,readFileSync,readdirSync,statSync,lstatSync} from 'node:fs';
import {receive,supported,formats} from './import.mjs';
import {spawn} from 'node:child_process';
import {basename,extname,resolve} from 'node:path';
import {randomUUID} from 'node:crypto';
import {autoEdit} from './auto-edit.mjs';
import {defaults,clips} from './timeline.mjs';

import {importImage,findPhoto} from './images.mjs';
const host='127.0.0.1:4317';
const read=p=>JSON.parse(readFileSync(p,'utf8'));
// Byte-range requests must not enumerate or sort the entire library.
function projectReview(id){
  if(typeof id!=='string'||!/^take-\w+$/.test(id))return;
  const folder='projects/'+id;
  if(!lstatSync(folder,{throwIfNoEntry:false})?.isDirectory())return;
  const review=lstatSync(folder+'/review.json',{throwIfNoEntry:false});
  return review?.isFile()?review:undefined;
}
function projectIndex(){
  return readdirSync('projects').flatMap(id=>{
    const review=projectReview(id);
    return review?[{id,created:review.mtimeMs}]:[];
  }).sort((a,b)=>b.created-a.created);
}
const takes=()=>projectIndex().map(entry=>entry.id);
let job={busy:false};
function processingError(label,detail){
  if(/ENOSPC|No space left/i.test(detail))return 'The drive is full. Free space and try again.';
  if(/EACCES|EPERM|Permission denied/.test(detail))return 'Allow access to the project drive and retry.';
  if(/Invalid image reference|Missing project image/.test(detail))return 'An overlay image is missing. Remove it in Motion editor or add it again.';
  if(/Check card time|Check motion plan/.test(detail))return 'Check the start times and labels in Motion editor.';
  if(/Install Google Chrome/.test(detail))return 'Install Google Chrome in Applications before exporting.';
  if(/Missing or empty media|ENOENT|No such file or directory/.test(detail))return 'A required file is missing. Check the project drive and installation.';
  if(label==='Import')return detail.match(/Need an audio track|Choose a clip up to 10 minutes/)?.[0]||'Cannot read this recording. Try H.264 MP4 with AAC audio or WAV.';
  return label+' failed. Check the server Terminal for details.';
}
function run(args,label){
  return new Promise((resolve,reject)=>{
    const p=spawn(process.execPath,args,{stdio:['ignore','pipe','pipe','ipc']});
    let output;
    p.on('message',msg=>{
      if(msg.previewReady)job.previewReady=true;
      if(msg.output){output=msg.output;job.embedded=msg.embedded}
    });
    p.stdout.on('data',data=>{
      const progress=[...String(data).matchAll(/(?:Rendered|Encoded) \d+\/\d+/g)].at(-1);
      if(String(data).includes('Reusing rendered video'))job.message='Reusing the previous render…';
      if(String(data).includes('Creating thumbnail'))job.message='Creating thumbnail…';
      if(progress) job.message=progress[0];
      if(String(data).includes('Preparing')) job.message='Transcribing on your Mac…';
    });
    let detail='';
    p.stderr.on('data',buf=>{detail=(detail+buf).slice(-2000)});
    p.stderr.pipe(process.stderr,{end:false});
    p.on('error',reject);
    p.on('close',code=>{
      if(code!==0||(label==='Export'&&!output))reject(Error(processingError(label,detail)));
      else resolve(output);
    });
  });
}
async function body(req){
  let s='';
  req.setEncoding('utf8');
  for await(const part of req){s+=part;if(s.length>500000) throw Error('Too much text');}
  return JSON.parse(s);
}
function stream(req,res,path){
  const size=statSync(path).size;
  const range=/^bytes=(\d+)-(\d*)$/.exec(req.headers.range||'');
  const start=range?Number(range[1]):0,end=range?.[2]?Math.min(Number(range[2]),size-1):size-1;
  if(start>end)return res.writeHead(416).end();
  if(range) res.setHeader('Content-Range','bytes '+start+'-'+end+'/'+size);
  res.writeHead(range?206:200,{'Accept-Ranges':'bytes','Content-Length':end-start+1,'Content-Type':path.endsWith('m4a')?'audio/mp4':'video/mp4'});
  createReadStream(path,{start,end}).on('error',()=>res.destroy()).pipe(res);
}
function audioPeaks(dir){
  if(!existsSync(dir+'/speech.wav'))return [];
  const wav=readFileSync(dir+'/speech.wav');
  const start=wav.indexOf('data')+8;
  const count=Math.floor((wav.length-start)/2);
  const peaks=Array.from({length:420},(_,i)=>{
    let peak=0;
    for(let n=Math.floor(count*i/420);n<Math.floor(count*(i+1)/420);n+=4)
      peak=Math.max(peak,Math.abs(wav.readInt16LE(start+n*2)));
    return peak;
  });
  const max=Math.max(1,...peaks);
  return peaks.map(p=>Math.sqrt(p/max));
}
const server=createServer(async(req,res)=>{
  const send=data=>res.end(JSON.stringify(data));
  res.setHeader('Cache-Control','no-store');
  res.setHeader('Cross-Origin-Resource-Policy','same-origin');
  res.setHeader('X-Frame-Options','DENY');
  if(req.headers.host!==host || (req.method!=='GET' && req.headers.origin!=='http://'+host))return res.writeHead(403).end();
  const url=new URL(req.url,'http://'+host), route=url.pathname,id=url.searchParams.get('id');
  const dir='projects/'+id;
  try{
    if(route==='/')return res.writeHead(200,{'Content-Type':'text/html; charset=utf-8'}).end(readFileSync('index.html'));
    if(route==='/studio.js'||route==='/workspace.css'){
      const mime=route.endsWith('.css')?'text/css':'text/javascript';
      return res.writeHead(200,{'Content-Type':mime}).end(readFileSync('ui'+route));
    }
    if(/^\/inter-[4567]00\.woff2$/.test(route)){
      const file='node_modules/@fontsource/inter/files/inter-latin-'+route.slice(7,10)+'-normal.woff2';
      return res.writeHead(200,{'Content-Type':'font/woff2'}).end(readFileSync(file));
    }
    if(route==='/live.js')return res.writeHead(200,{'Content-Type':'text/javascript'}).end(readFileSync('live.js'));
    if(route==='/player.js')return res.writeHead(200,{'Content-Type':'text/javascript'}).end(readFileSync('.cache/player.js'));
    if(route==='/motion-ui.js')return res.writeHead(200,{'Content-Type':'text/javascript'}).end(readFileSync('motion-ui.js'));
    if(route==='/demo')return stream(req,res,'docs/motion.mp4');
    if(route==='/job')return send(job);
    if(route==='/capabilities')return send({autoEdit:true,director:true});
    if(route==='/list')return send(projectIndex().map(({id,created})=>{
      const folder=resolve('projects',id);
      const {source,duration,displayName}=read(folder+'/review.json');
      const name=displayName||basename(source).replace(/^[0-9a-f]{8}-/,'');
      return {id,name,duration,folder,source,created,
        exports:readdirSync(folder).filter(f=>/^preview-[a-f0-9]+\.mp4$/.test(f)).length};
    }));
    if(!['/upload','/choose'].includes(route)&&!projectReview(id))return res.writeHead(404).end();
    if(route==='/find-photo'&&req.method==='POST'){
      if(job.busy)return send({error:'Wait for processing to finish.'});
      job.busy=true;
      try{
        const {query,skip}=await body(req);
        const photo=await findPhoto(dir,query,skip);
        save(dir+'/'+photo.asset+'.source.json',photo);
        return send(photo);
      }catch{return send({error:'No usable result. Retry or upload a photo.'})}
      finally{job.busy=false}
    }
    if(route==='/music'&&req.method==='POST'){
      if(job.busy)return send({error:'Wait for the current task to finish.'});
      job={busy:true,id,message:'Importing background music…'};
      try{
        const music=await importMusic(dir,req,basename(url.searchParams.get('name')||''),read(dir+'/review.json').duration,job);
        return send({music});
      }catch(e){return send({error:e.message})}
      finally{job.busy=false}
    }
    if(route==='/image'&&req.method==='POST'){
      if(job.busy)return send({error:'Wait for processing to finish.'});
      job.busy=true;
      try{
        const link=req.headers['content-type']==='application/json'?(await body(req)).link:null;
        return send({asset:await importImage(dir,req,link)});
      }catch(e){return send({error:e.message.startsWith('Choose')?e.message:'Use a direct public HTTPS image link or choose a local JPG, PNG or WebP under 10 MB.'})}
      finally{job.busy=false}
    }
    if(route==='/delete-permanently'&&req.method==='POST'){
      const data=await body(req);
      if(job.busy)return send({error:'Wait for the current task to finish.'});
      try{
        return send(data.token?confirmRemoval(id,data,takes()):previewRemoval(id,data.file,takes()));
      }catch(e){return send({error:e.message})}
    }
    if(route==='/draft'&&req.method==='POST'){
      // During a render the child has already prepared an atomic timeline.
      if(job.busy&&job.id===id&&job.previewReady)return send(read(dir+'/timeline.json'));
      if(job.busy)return res.writeHead(409,{'Retry-After':'1'}).end();
      if(!existsSync(dir+'/speech.wav')||!['audio.m4a','video.mp4'].some(f=>existsSync(dir+'/media/'+f))){
        res.statusCode=422;
        return send({error:'Project media is missing. Reimport the original recording.'});
      }
      job={busy:true,id,message:'Preparing framing, cuts and voice…'};
      try{
        await run(['preview.mjs','plan',dir],'Preview');
        return send(read(dir+'/timeline.json'));
      }catch(e){
        res.statusCode=422;
        return send({error:e.message});
      }finally{job.busy=false}
    }
    if(route==='/take'){
      const info=read(dir+'/review.json');
      const outputs=readdirSync(dir).filter(f=>/^preview-[\da-f]+\.mp4$/.test(f)).sort((a,b)=>statSync(dir+'/'+b).mtimeMs-statSync(dir+'/'+a).mtimeMs);
      const words=read(dir+'/transcript.json').chunks;
      const manual=existsSync(dir+'/motion.json');
      const timeline=existsSync(dir+'/timeline.json')?read(dir+'/timeline.json'):null;
      const waveform=audioPeaks(dir);
      const automatic=completeCues(autoCues(words),words);
      return send({automatic,clips:timeline?.clips,waveform,outputs,manual,cues:manual?completeCues(read(dir+'/motion.json'),words):automatic,warning:timeline?.warning||'',model:info.model,duration:info.duration,words:read(dir+'/transcript.json').chunks,settings:{...defaults,...(existsSync(dir+'/settings.json')?read(dir+'/settings.json'):{})}});
    }
    if(route==='/reveal'&&req.method==='POST'){
      const file=url.searchParams.get('file');
      try{
        downloadName(file);
        if(!existsSync(dir+'/'+file))throw Error('Missing export');
        await revealDownload(file);
        return send({ok:true});
      }catch{return send({ok:false})}
    }
    if(route==='/thumbnail'&&req.method==='GET'){
      const file=url.searchParams.get('file');
      if(!/^preview-[a-f0-9]{8}\.mp4$/.test(file)||!existsSync(dir+'/'+file))return res.writeHead(404).end();
      const jpeg=await thumbnail(dir+'/'+file);
      if(url.searchParams.has('download'))res.setHeader('Content-Disposition','attachment; filename="'+downloadName(file).replace('.mp4','.jpg')+'"');
      return res.writeHead(200,{'Content-Type':'image/jpeg','Content-Length':jpeg.length}).end(jpeg);
    }
    if(route==='/download'){
      const file=url.searchParams.get('file');
      if(!/^preview-[a-f0-9]+\.mp4$/.test(file)||!existsSync(dir+'/'+file))return res.writeHead(404).end();
      res.setHeader('Content-Disposition','attachment; filename="'+downloadName(file)+'"');
      return stream(req,res,dir+'/'+file);
    }
    if(route==='/media'){
      const file=url.searchParams.get('file');
      if(/^[a-f0-9]{20}\.webp$/.test(file)&&existsSync(dir+'/media/'+file)){
        res.writeHead(200,{'Content-Type':'image/webp'});
        return createReadStream(dir+'/media/'+file).pipe(res);
      }
      if(isMusic(file)&&lstatSync(dir+'/media/'+file,{throwIfNoEntry:false})?.isFile())return stream(req,res,dir+'/media/'+file);
      if(['level.m4a','video.mp4','audio.m4a'].includes(file)&&existsSync(dir+'/media/'+file))return stream(req,res,dir+'/media/'+file);
      if(file&&!/^preview-[\da-f]+\.mp4$/.test(file))return res.writeHead(404).end();
      return stream(req,res,dir+'/'+(file||(existsSync(dir+'/media/audio.m4a')?'media/audio.m4a':'media/video.mp4')));
    }
    if(!['/upload','/choose','/save','/render','/suggest','/auto'].includes(route))return res.writeHead(404).end();
    if(req.method!=='POST')return res.writeHead(405,{Allow:'POST'}).end();
    if(job.busy){
      res.writeHead(409,{'Retry-After':'1','Content-Type':'application/json'});
      return send({error:true,message:'Wait for the current task to finish.'});
    }
    job={busy:true,message:'Preparing…',id};
    try{
      if(route==='/upload'||route==='/choose'){
        const name=basename(url.searchParams.get('name')||'').trim();
        let path;
        if(route==='/choose'||extname(name).toLowerCase()==='.zip'){
          const {token,index}=route==='/choose'?await body(req):{token:await storeZip(req,job)};
          let keep=false;
          try{
            if(index===-1){job.busy=false;job.message='Import cancelled';return send(job)}
            job.message='Checking video files…';
            const result=await extract(token,index,job);
            if(result.choices){
              keep=true;job.busy=false;job.message='Choose a video from the ZIP';
              return send({...job,...result});
            }
            path=result.dest;
          }finally{if(!keep)discard(token)}
        }else{
          if(!supported(name))throw Error('Unsupported '+(extname(name)||'file')+'. Choose a video, ZIP or audio file.');
          path='input/'+randomUUID().slice(0,8)+'-'+name;
        }
        try{
          if(route==='/upload'&&extname(name).toLowerCase()!=='.zip')await receive(req,path,job);
          job.message='Preparing video and audio…';
          await run(['prepare.mjs',path],'Import');
        }catch(e){
          if(e.code!=='EEXIST'&&existsSync(path))unlinkSync(path);
          throw e;
        }
        job.id=basename(readFileSync('projects/latest','utf8'));
      }else{
        const {texts,settings,cues:submitted,brief,storyboard=false,images=[],assets=[],local=false}=await body(req);
        let cues=submitted;
        const t=read(dir+'/transcript.json');
        if(texts.length!==t.chunks.length||texts.some(x=>typeof x!=='string'||x.length>200))throw Error('Check captions');
        const duration=read(dir+'/review.json').duration;
        const checked=list=>validCues(list,duration).map(c=>{
          if(c.type==='image'&&!existsSync(dir+'/media/'+c.items[0]+'.webp'))throw Error('Missing project image');
          return c;
        });
        if(route==='/suggest'){
          job.message='Planning with Codex…';
          try{const result=await suggest(t.chunks.map((w,i)=>({...w,text:texts[i]})),duration,String(brief),undefined,checked(images).filter(c=>c.type==="image"),storyboard);
            if(storyboard)Object.assign(job,result);
            else job.cues=result;
          }
          catch{throw Error('Codex unavailable or invalid plan. Check CLI sign-in or use automatic cards.');}
          job.busy=false;job.message='Review the proposed cards';
          return send(job);
        }
        // Older open tabs omit music. Only an explicit null removes the saved track.
        const music=musicSettings(dir,Object.hasOwn(settings,'music')?settings.music:
          existsSync(dir+'/settings.json')?read(dir+'/settings.json').music:null);
        const look=looks.includes(settings.look)?settings.look:route==='/auto'?'technical':'classic';
        const intensity=[1,2,3].includes(settings.intensity)?settings.intensity:2;
        if(route==='/auto'){
          if(!Array.isArray(assets)||assets.length>16||assets.some(id=>typeof id!=='string'||!(/^[a-f0-9]{20}$/).test(id)||
            !lstatSync(dir+'/media/'+id+'.webp',{throwIfNoEntry:false})?.isFile()))throw Error('Check the selected images.');
          const words=t.chunks.map((w,i)=>({...w,text:texts[i].trim()}));
          const log=settings.trim&&existsSync(dir+'/processing.json')?read(dir+'/processing.json').log:'';
          job.message=assets.length?'Matching photos to speech and animating scenes…':'Directing animations from the transcript…';
          const result=await autoEdit({dir,words,duration,clips:clips(duration,log||'',words),existing:checked(cues??[]),assets,look,intensity,local:local===true});
          cues=result.cues;
          settings.graphics=true;
          job.summary={fallback:result.fallback,unused:result.unused,
            diagrams:cues.filter(c=>c.type!=='image').length,placed:assets.length-result.unused.length};
        }
        if(cues!=null){
          const words=t.chunks.map((w,i)=>({...w,text:texts[i].trim()}));
          save(dir+'/motion.json',checked(completeCues(checked(cues),words)));
        }
        else if(existsSync(dir+'/motion.json'))unlinkSync(dir+'/motion.json');
        const options={};
        for(const key of Object.keys(defaults))options[key]=key==='shape'?(settings.shape==='box'?'box':'circle'):key==='font'?(['Bold','Editorial','Mono'].includes(settings.font)?settings.font:'Bold'):key==='color'?(/^#[\da-f]{6}$/i.test(settings.color)?settings.color:defaults.color):!!settings[key];
        if(music)options.music=music;
        options.look=look;options.intensity=intensity;
        options.aspect=canvasSize(settings.aspect).ratio;
        options.quickExport=settings.quickExport===true;
        options.coverFrame=Number.isSafeInteger(settings.coverFrame)&&settings.coverFrame>=0&&settings.coverFrame<Math.ceil(duration*30)?settings.coverFrame:null;
        if(!existsSync(dir+'/original.json'))save(dir+'/original.json',t);
        t.chunks.forEach((w,i)=>w.text=texts[i].trim());
        t.text=t.chunks.map(w=>w.text).join(' ').trim();
        save(dir+'/transcript.json',t);
        save(dir+'/settings.json',options);
        if(route==='/render'){
          job.message='Rendering MP4…';
          const output=await run(['preview.mjs','render',dir],'Export');
          job.file=basename(output);
          try{job.saved=saveDownload(output)}
          catch(error){console.warn('Downloads copy failed:',error.message)}
          if(job.saved){
            try{job.jpg=saveThumbnail(output,await thumbnail(output))}
            catch(error){console.warn('Thumbnail copy failed:',error.message)}
          }
        }
      }
      job.message=route==='/auto'?'Auto edit saved':route==='/render'?(job.saved?'Saved to Downloads · '+job.saved:'Export ready in project. Click Download MP4 to save a copy.'):route==='/save'?'Saved':'Import complete · transcript ready';
    }catch(e){job.message=e.message;job.error=true;}
    finally{job.busy=false;}
    send(job);
  }catch{res.writeHead(400).end();}
}).listen(4317,'127.0.0.1',()=>console.log('Zynsta · http://'+host));

server.requestTimeout=30*60*1000;
