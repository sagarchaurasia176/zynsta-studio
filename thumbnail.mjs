import {execFile} from 'node:child_process';
import {promisify} from 'node:util';
import {resolve} from 'node:path';
import {rename,rm,writeFile} from 'node:fs/promises';
import {randomUUID} from 'node:crypto';
import sharp from 'sharp';

const run=promisify(execFile);
const bin=resolve('node_modules/@remotion/compositor-darwin-arm64');
async function media(tool,args){
 const result=await run(resolve(bin,tool),['-loglevel','error',...args],
  {cwd:bin,encoding:'buffer',timeout:60000,maxBuffer:16*1024*1024});
 return result.stdout;
}
async function frame(path,index,fps){
 const data=await media('ffmpeg',['-ss',(Math.floor(index*1e6/fps)/1e6).toString(),'-i',path,'-map','0:v:0',
  '-frames:v','1','-q:v','2','-f','image2pipe','-vcodec','mjpeg','pipe:1']);
 if(!data.length)throw Error('Frame unavailable');
 return data;
}
async function select(path,count,chosen,fps){
 if(Number.isSafeInteger(chosen)&&chosen>=0)return frame(path,Math.min(chosen,count-1),fps);
 // Compare small grayscale versions. Avoid blank frames and heavily clipped highlights.
 let best,score=-Infinity;
 for(const index of new Set([.16,.38,.62,.82,0].map(t=>Math.floor(count*t)))){
  let data;
  try{data=await frame(path,index,fps)}catch{continue}
  const pixels=await sharp(data).resize(90,160).greyscale().raw().toBuffer();
  let edges=0,clipped=0;
  for(let i=90;i<pixels.length;i++){
   if(pixels[i]<9||pixels[i]>246)clipped++;
   edges+=Math.abs(pixels[i]-pixels[i-90]);
  }
  const quality=edges-8*clipped;
  if(quality>score){best=data;score=quality}
  if(index===0)break;
 }
 if(!best)throw Error('No usable thumbnail frame');
 return best;
}

export async function thumbnail(file){
 const path=resolve(file);
 const probe=JSON.parse(await media('ffprobe',['-show_streams','-of','json',path]));
 const picture=probe.streams.find(s=>s.disposition?.attached_pic);
 if(picture)return media('ffmpeg',['-i',path,'-map','0:'+picture.index,'-frames:v','1','-c','copy','-f','image2pipe','pipe:1']);
 const video=probe.streams.find(s=>s.codec_type==='video');
 const [num,den]=video.avg_frame_rate.split('/').map(Number);
 const fps=num/den||30;
 return select(path,Number(video.nb_frames)||Math.max(1,Math.floor(video.duration*fps)),null,fps);
}

export async function embedThumbnail(file,count,chosen,fps=30){
 const path=resolve(file);
 const jpeg=await select(path,count,chosen,fps);
 const base=path+'.'+randomUUID();
 const cover=base+'.jpg',temp=base+'.mp4';
 try{
  await writeFile(cover,jpeg,{flag:'wx'});
  await media('ffmpeg',['-n','-i',path,'-i',cover,'-map','0:v:0','-map','0:a?',
   '-map','1:v:0','-c','copy','-disposition:v:1','attached_pic','-movflags','+faststart',temp]);
  const check=JSON.parse(await media('ffprobe',['-show_streams','-of','json',temp]));
  if(!check.streams.some(s=>s.disposition?.attached_pic))throw Error('Cover could not be embedded');
  await rename(temp,path);
 }finally{
  await Promise.all([cover,temp].map(f=>rm(f,{force:true})));
 }
}
