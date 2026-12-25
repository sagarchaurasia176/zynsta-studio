import {execFileSync} from 'node:child_process';
import {supported} from './import.mjs';
import {resolve} from 'node:path';
import {groq} from "./groq.mjs";
import {readFileSync,mkdirSync, mkdtempSync, statSync, writeFileSync} from 'node:fs';
import {transcribe} from './transcribe.mjs';

const bin = resolve('node_modules/@remotion/compositor-darwin-arm64');
function media(tool, args) {
  return execFileSync(resolve(bin, tool), ['-v','error',...args], {cwd:bin,encoding:'utf8'});
}
function prepareSource(path) {
  if (!path || !supported(path) ||
      !statSync(path,{throwIfNoEntry:false})?.isFile()) {
    throw Error('Choose a local video or audio file, e.g. npm run prepare-video -- input/take.mov');
  }
  const source = resolve(path);
  const info = JSON.parse(media('ffprobe',['-show_streams','-show_format','-of','json',source]));
  const video = info.streams.find(s => s.codec_type==='video' && !s.disposition.attached_pic);
  const duration = Number(info.format.duration);
  if (!info.streams.some(s=>s.codec_type==='audio')) throw Error('Need an audio track');
  if (!(duration>0 && duration<=600)) throw Error('Choose a clip up to 10 minutes');
  mkdirSync('projects',{recursive:true});
  const dir = mkdtempSync('projects/take-');
  mkdirSync(dir+'/media');
  const audio = resolve(dir,'speech.wav');
  const input = ['-n','-i',source];
  media('ffmpeg',[...input,'-map','0:a:0','-ac','1','-ar','16000','-c:a','pcm_s16le',audio]);
  if (!video) {
    media('ffmpeg',[...input,'-map','0:a:0','-c:a','aac','-f','mp4',resolve(dir,'media/audio.m4a')]);
    return {dir,audio,source,duration};
  }
  media('ffmpeg',[...input,'-map','0:'+video.index,'-map','0:a:0','-vf',
    'scale=1920:1920:force_original_aspect_ratio=decrease:force_divisible_by=2',
    '-pix_fmt','yuv420p','-c:v','libx264','-preset','veryfast','-crf','18','-c:a','aac',
    '-movflags','+faststart',resolve(dir,'media/video.mp4')]);
  return {dir,audio,source,duration};
}

try {
  const {dir,audio,source,duration} = prepareSource(process.argv[2]);
  console.log('Preparing',dir);
  let result, model='Xenova/whisper-base.en';
  if (process.argv[3]==='--groq') {
    try {
      result=await groq(audio,readFileSync(0,'utf8').trim());
      model='groq/whisper-large-v3';
    } catch (error) {
      console.warn('Cloud transcription failed. Using local Whisper.',error.message);
    }
  }
  const {text,chunks}=result ?? await transcribe(audio);
  console.log('Model:',model);
  const save = (name,data)=>writeFileSync(dir+'/'+name,JSON.stringify(data,null,2)+'\n');
  save('transcript.json',{text,chunks});
  save('review.json',{source,duration,model,addedAssets:[],
    review:['Verify transcript and timing','Check rights to source footage and background audio',
      'Original preserved. Preview encoding may not retain signed credentials.']});
  writeFileSync('projects/latest',dir);
  console.log(text || 'No speech detected');
  console.log('Review with npm run studio or npm run render');
} catch (error) {
  console.error(error.message);
  process.exitCode=1;
}
