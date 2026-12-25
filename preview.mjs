import {plan} from "./timeline.mjs";
import {writeFileSync,readFileSync,existsSync} from 'node:fs';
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
writeFileSync(dir+'/timeline.json',JSON.stringify(timeline,null,2));
if(mode==='plan')process.exit(0);
const args = [mode,'src/index.jsx'];
const output=dir+'/preview-'+randomUUID().slice(0,8)+'.mp4';
if (mode==='render') args.push('LinkedIn',output,
  '--browser-executable=/Applications/Google Chrome.app/Contents/MacOS/Google Chrome','--concurrency=2');
execFileSync('node_modules/.bin/remotion',[...args,'--public-dir='+dir+'/media',
  '--props='+dir+'/timeline.json'],{stdio:'inherit'});

if(mode==='render')process.send?.({output});
