import {execFile} from 'node:child_process';
import {promisify} from 'node:util';
import {randomBytes} from 'node:crypto';
import {lstatSync} from 'node:fs';
import {rm,rename,writeFile} from 'node:fs/promises';
import {basename,extname,resolve} from 'node:path';
import {receive} from './import.mjs';

const run=promisify(execFile);
const cwd=resolve('node_modules/@remotion/compositor-darwin-arm64');
const limit=100*1024*1024;
const formats=['.mp3','.wav','.m4a','.aac','.flac','.ogg'];
export const isMusic=file=>typeof file==='string'&&/^music-[a-f0-9]{20}\.m4a$/.test(file);

export function musicSettings(dir,music){
 if(music==null)return null;
 if(!isMusic(music.file)||!lstatSync(dir+'/media/'+music.file,{throwIfNoEntry:false})?.isFile())
   throw Error('Background music is missing. Replace or remove it.');
 const clamp=(x,max,defaultValue)=>Number.isFinite(x)?Math.min(max,Math.max(0,x)):defaultValue;
 return {file:music.file,name:basename(String(music.name||'Instrumental')).slice(0,128),
   volume:clamp(music.volume,100,12),fade:clamp(music.fade,10,3),duck:music.duck!==false};
}

export async function importMusic(dir,req,name,duration,job){
 const ext=extname(name).toLowerCase();
 if(!formats.includes(ext))throw Error('Choose an MP3, WAV, M4A, AAC, FLAC or OGG file.');
 const size=Number(req.headers['content-length']);
 if(!Number.isSafeInteger(size)||size<1||size>limit)throw Error('Choose a nonempty music file up to 100 MB.');
 const id=randomBytes(10).toString('hex'),file='music-'+id+'.m4a';
 const input=resolve(dir,'.track-'+id+ext),output=resolve(dir,'.track-'+id+'.m4a.tmp');
 const pcm=resolve(dir,'track-'+id+'.wav'),list=resolve(dir,'.track-'+id+'.txt');
 const args=['-v','error','-protocol_whitelist','file','-format_whitelist','aac,flac,mov,mp4,m4a,3gp,3g2,mj2,mp3,ogg,wav'];
 if(!Number.isFinite(duration)||duration<=0||duration>601)throw Error('Check the recording duration.');
 try{
   await receive(req,input,job);
   job.message='Preparing background music…';
   // Decode once to get a reliable duration and avoid repeating AAC/MP3 encoder padding.
   const length=Math.max(1.1,duration+.25);
   await run('./ffmpeg',[...args,'-nostdin','-i',input,'-map','0:a:0','-map_metadata','-1',
     '-t',String(length),'-ar','48000','-ac','2','-c:a','pcm_s16le',pcm],{cwd,timeout:60000});
   const {stdout}=await run('./ffprobe',['-v','error','-show_entries','format=duration','-of','json',pcm],{cwd,timeout:15000});
   const seconds=Number(JSON.parse(stdout).format.duration);
   if(!Number.isFinite(seconds)||seconds<1)throw Error('No audio');
   // Only the generated basename enters the concat list. Fades use the edited clock.
   await writeFile(list,('file '+basename(pcm)+'\n').repeat(Math.ceil(length/seconds)),{flag:'wx'});
   await run('./ffmpeg',['-v','error','-nostdin','-protocol_whitelist','file','-f','concat','-safe','1','-i',list,
     '-map','0:a:0','-map_metadata','-1','-vn','-t',String(length),
     '-af','loudnorm=I=-18:TP=-2:LRA=10','-ar','48000','-ac','2','-c:a','aac','-b:a','192k','-f','mp4',output],
     {cwd,timeout:150000});
   await rename(output,resolve(dir,'media',file));
   return musicSettings(dir,{file,name});
 }catch{
   throw Error('Could not read this track. Choose an unprotected audio file at least one second long.');
 }finally{
   await Promise.all([input,pcm,list,output].map(path=>rm(path,{force:true})));
 }
}
