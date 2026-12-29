import {copyFileSync,constants,renameSync,rmSync} from 'node:fs';
import {basename,resolve} from 'node:path';
import {remember,stamp,previousRender,renderKey} from './render-cache.mjs';
import {embedThumbnail} from './thumbnail.mjs';
import {plan} from "./timeline.mjs";
import {readFileSync,existsSync} from 'node:fs';
import {execFileSync} from 'node:child_process';
import {randomUUID} from 'node:crypto';
const mode = process.argv[2];
const dir = process.argv[3] ?? (existsSync('projects/latest') && readFileSync('projects/latest','utf8'));
if (!dir || !/^projects\/take-\w+$/.test(dir)) throw Error('Prepare a video first');
const read = name=>JSON.parse(readFileSync(dir+'/'+name+'.json','utf8'));
const props = {duration:read('review').duration, words:read('transcript').chunks};
if (existsSync(dir+'/media/audio.m4a')) {
  const wav = readFileSync(dir+'/speech.wav');
  const start = wav.indexOf('data')+8;
  props.peaks = Array.from({length:64},(_,i)=>{
    const bounds = n=>start+2*Math.floor((wav.length-start)*n/128);
    let peak=0;
    for(let j=bounds(i);j<bounds(i+1);j+=2) peak=Math.max(peak,Math.abs(wav.readInt16LE(j)));
    return peak;
  });
}
const timeline=plan(dir,props,existsSync(dir+'/settings.json')?read('settings'):{});
remember(dir+'/timeline.json',timeline);
if(mode==='plan')process.exit(0);
if(mode==='render')process.send?.({previewReady:true});
const common=['--public-dir='+resolve(dir,'media'),'--props='+resolve(dir,'timeline.json')];
if(mode==='studio'){
  execFileSync('node_modules/.bin/remotion',['studio','src/index.jsx',...common],{stdio:'inherit'});
}else if(mode==='render'){
  const key=renderKey(dir,timeline);
  const prior=previousRender(dir,key);
  const cover=timeline.opts.coverFrame??null;
  const id=randomUUID().slice(0,8);
  const output=dir+'/preview-'+id+'.mp4';
  const temp=dir+'/.render-'+id+'.mp4';
  let embedded=false;
  try{
    if(prior){
      console.log('Reusing rendered video…');
      copyFileSync(dir+'/'+prior.file,temp,constants.COPYFILE_FICLONE|constants.COPYFILE_EXCL);
      embedded=prior.embedded&&prior.cover===cover;
    }else{
      const browser='/Applications/Google Chrome.app/Contents/MacOS/Google Chrome';
      if(!existsSync(browser))throw Error('Install Google Chrome in Applications');
      execFileSync('node_modules/.bin/remotion',['render','src/index.jsx','LinkedIn',temp,
        '--browser-executable='+browser,'--concurrency='+(timeline.opts.quickExport?4:2),
        ...(timeline.opts.quickExport?['--scale='+2/3,'--x264-preset=veryfast']:[]),...common],{stdio:'inherit'});
    }
    if(!embedded){
      console.log('Creating thumbnail…');
      try{
        const frames=timeline.clips.reduce((n,c)=>n+c.length,0);
        const step=timeline.opts.quickExport?2:1;
        await embedThumbnail(temp,Math.ceil(frames/step),cover===null?null:Math.floor(cover/step),30/step);
        embedded=true;
      }catch(e){
        if(prior?.embedded)throw Error('Could not replace the previous thumbnail');
        console.warn('MP4 rendered without an embedded thumbnail.',e.message);
      }
    }
    renameSync(temp,output);
    remember(dir+'/last-render.json',{key,file:basename(output),stamp:stamp(output),cover,embedded});
    console.log('Exported',output);
    process.send?.({output,embedded});
  }finally{rmSync(temp,{force:true})}
}else throw Error('Unknown preview mode');
