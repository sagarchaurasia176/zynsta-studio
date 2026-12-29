import {captionWords,completeCues} from './src/speech.mjs';
import {track,autoCues,validCues} from './director.mjs';
import {suppress} from './audio.mjs';
import {musicSettings} from './music.mjs';
import {cached,remember,stamp} from './render-cache.mjs';
import {existsSync,readFileSync,renameSync,rmSync} from 'node:fs';
import {spawnSync} from 'node:child_process';
import {resolve} from 'node:path';
export const defaults={shape:"circle",font:"Bold",denoise:true,face:true,progress:true,trim:true,normalize:true,captions:true,zoom:true,graphics:true,color:'#ffdf35'};
export function clips(duration,log,words){
  const total=Math.ceil(duration*30), list=[];
  let from=0;
  for(const [,a,b] of log.matchAll(/silence_start: ([\d.]+)[\s\S]*?silence_end: ([\d.]+)/g)){
    const end=Math.ceil((+a+0.16)*30), next=Math.floor((+b-0.16)*30);
    if(end<=from || next<=end || next>=total || words.some(({timestamp:[s,e]})=>s<next/30 && (e??s+.3)>end/30)) continue;
    list.push({from,length:end-from});
    from=next;
  }
  list.push({from,length:total-from});
  return list;
}
export function plan(dir,props,settings){
  const opts={...defaults,...settings};
  if(opts.music)opts.music=musicSettings(dir,opts.music);
  const cwd=resolve('node_modules/@remotion/compositor-darwin-arm64');
  function ff(...args){
    const r=spawnSync('./ffmpeg',['-hide_banner','-nostats',...args],{cwd,encoding:'utf8'});
    if(r.status!==0) throw Error(r.stderr||'FFmpeg failed');
    return r.stderr;
  }
  const cachePath=dir+'/processing.json';
  const cache=cached(cachePath)||{};
  let log='';
  if(opts.trim){
    const speech=resolve(dir,'speech.wav');
    const key=stamp(speech);
    log=cache.speech===key&&typeof cache.log==='string'?cache.log:ff('-i',speech,'-af','silencedetect=n=-38dB:d=0.65','-f','null','-');
    Object.assign(cache,{speech:key,log});
  }
  const source=resolve(dir,'media',props.peaks?'audio.m4a':'video.mp4');
  const sourceID=stamp(source);
  if(opts.normalize||opts.denoise){
    const level=resolve(dir,'media/level.m4a');
    const key=[sourceID,opts.normalize,opts.denoise,stamp(new URL('./audio.mjs',import.meta.url)),'v1'].join('|');
    if(cache.audio!==key||!existsSync(level)||cache.level!==stamp(level)){
      const clean=resolve(dir,'clean-'+process.pid+'.wav'),tmp=level+'.'+process.pid+'.tmp';
      try{
        if(opts.denoise){
          ff('-y','-i',source,'-vn','-ar','48000','-ac','1','-c:a','pcm_s16le',clean);
          suppress(clean);
        }
        const filters=opts.normalize?['-af','loudnorm=I=-16:TP=-1.5:LRA=11']:[];
        ff('-y','-i',opts.denoise?clean:source,'-vn',...filters,'-ar','48000','-c:a','aac','-f','mp4',tmp);
        renameSync(tmp,level);
        Object.assign(cache,{audio:key,level:stamp(level)});
      }finally{rmSync(clean,{force:true});rmSync(tmp,{force:true})}
    }
  }
  remember(cachePath,cache);
  let faces=[],warning='';
  if(opts.face&&!props.peaks){
    try {faces=track(dir,props.duration);}
    catch {warning='Face detection unavailable. Kept source framing.';console.warn(warning);}
  }
  const custom=dir+'/motion.json';
  const cues=existsSync(custom)?validCues(JSON.parse(readFileSync(custom)),props.duration):autoCues(props.words);
  return {...props,words:captionWords(props.words),opts,faces,cues:completeCues(cues,props.words),warning,clips:clips(props.duration,log,props.words)};
}
