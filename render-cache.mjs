import {createHash} from 'node:crypto';
import {lstatSync,readFileSync,readdirSync,renameSync,writeFileSync,rmSync} from 'node:fs';
import {randomUUID} from 'node:crypto';

export function stamp(path){
 const s=lstatSync(path,{bigint:true});
 if(!s.isFile()||!s.size)throw Error('Missing or empty media: '+path.split('/').pop());
 return [s.ino,s.size,s.mtimeNs,s.ctimeNs].join(':');
}
export function cached(file){
 try{return JSON.parse(readFileSync(file,'utf8'))}catch{return null}
}
export function remember(path,data){
 const temp=path+'.'+randomUUID()+'.tmp';
 // Replace only after a complete write on the same volume.
 try{
  writeFileSync(temp,JSON.stringify(data),{flag:'wx'});
  renameSync(temp,path);
 }catch(error){
  if(error.code!=='EEXIST'){
   try{rmSync(temp,{force:true})}catch{}
  }
  throw error;
 }
}
export function renderKey(dir,timeline){
 // Cover artwork can be changed by remuxing, without redrawing the frames.
 const {coverFrame,...opts}=timeline.opts;
 const hash=createHash('sha256').update(JSON.stringify({...timeline,opts}));
 const media=[timeline.peaks?'audio.m4a':'video.mp4'];
 if(opts.music)media.push(opts.music.file);
 if(opts.normalize||opts.denoise)media.push('level.m4a');
 for(const c of timeline.cues)if(c.type==='image')media.push(c.items[0]+'.webp');
 for(const name of new Set(media))hash.update(stamp(dir+'/media/'+name));
 for(const folder of ['src','explainer']){
  for(const f of readdirSync(folder).filter(x=>/\.(jsx|tsx|mjs|css)$/.test(x)).sort())
   hash.update(f).update(readFileSync(folder+'/'+f));
 }
 return hash.update(readFileSync(new URL('./preview.mjs',import.meta.url)))
   .update(readFileSync(new URL('./package-lock.json',import.meta.url))).digest('hex');
}
export function previousRender(dir,key){
 const record=cached(dir+'/last-render.json');
 if(record?.key!==key||!/^preview-[a-f0-9]{8}\.mp4$/.test(record.file))return null;
 try{if(record.stamp===stamp(dir+'/'+record.file))return record}catch{}
 return null;
}
