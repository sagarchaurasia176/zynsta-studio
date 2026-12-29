import assert from 'node:assert/strict';
import {clips} from './timeline.mjs';
const log='silence_start: 1\nsilence_end: 2';
assert.deepEqual(clips(3,log,[]),[{from:0,length:35},{from:55,length:35}]);
assert.deepEqual(clips(3,log,[{timestamp:[1.3,1.8]}]),[{from:0,length:90}]);
assert.deepEqual(clips(3,'',[]),[{from:0,length:90}]);
console.log('Timeline checks passed');
import {autoCues,validCues} from './director.mjs';
import {framing} from './src/framing.mjs';
const words=['LLMs','API','Docker','12%'].map((text,i)=>({text,timestamp:[i*3,i*3+1]}));
assert.deepEqual(autoCues(words).map(c=>c.type),['list','metric']);
assert.throws(()=>validCues([{at:0,type:'script',title:'x'}],1));
assert.equal(framing([],0,1).transform,'scale(1)');
const right=framing([[0,.7,.45,.1,.2,16/9]],0,1);
assert.match(right.transform,/translate\(-/);
console.log('Motion and framing checks passed');
import {suggest} from './suggest.mjs';
import {writeFileSync,mkdirSync} from 'node:fs';
mkdirSync('.cache',{recursive:true});
const sample=[{at:2,type:'flow',title:'API',items:['Client','Server']}];
const speech=['API','Client','Server'].map((text,i)=>({text,timestamp:[i+2,i+2.5]}));
const result=await suggest(speech,12,'Keep it simple',async(bin,args,{cwd},prompt)=>{
  assert.ok(prompt.includes('Client'));
  assert.ok(args.includes('read-only'));
  assert.equal(args.at(-1),'-');
  writeFileSync(cwd+'/plan.json',JSON.stringify({cues:sample}));
});
assert.deepEqual(result,sample);
console.log('Mock planning handoff passed');
import {shot} from './src/explain.mjs';
const casual=['LMM','type','sky','blue','divides','piece','model','next','word','predictor'].map((text,i)=>({text,timestamp:[3*i,3*i+1]}));
const planned=autoCues(casual);
assert.ok(planned.some(c=>c.type==='split'));
assert.ok(planned.some(c=>c.type==='odds'));
assert.equal(shot(planned,3).p,1);
console.log('Conversational cues and continuous presenter layout passed');

const photo={at:1,type:'image',title:'Processor',items:['0123456789abcdefabcd']};

assert.equal(shot([photo],6),undefined);
const withPhoto=await suggest(words,12,'Place processor on mention',async(bin,args,{cwd},prompt)=>{
  assert.ok(prompt.includes('Processor'));
  writeFileSync(cwd+'/plan.json',JSON.stringify({cues:[{...photo,at:5},...sample]}));
},[photo]);
assert.deepEqual(withPhoto,[photo]);
const {download}=await import('./images.mjs');
await assert.rejects(download('https://127.0.0.1/a.png'),/blocked/);
await assert.rejects(download('http://example.com/a.png'),/HTTPS/);
console.log('Image timing, mock planning and URL safeguards passed');

const narration=['paying','for','servers','upload','a','video','instructions','guide','edits','solve','this','problem'];
const sequence=autoCues(narration.map((text,i)=>({text,timestamp:[i*1.6,i*1.6+1]})));
assert.deepEqual(sequence.map(c=>c.items[0]),['paying','upload','instructions','solve']);
assert.ok(sequence.every(c=>c.items.every(x=>narration.includes(x))));
assert.equal(shot(sequence,4.65).p,1);
assert.equal(shot(sequence,4.81).p,1);
assert.equal(shot(sequence,21),undefined);
console.log('Narrated actions and connected diagram transitions passed');

import {grounded} from './suggest.mjs';
import {imageTrack,photoScene,matchPhrase} from './src/overlays.mjs';
assert.ok(grounded(sample[0],speech));
assert.ok(!grounded({...sample[0],items:['Client','Server','Profit']},speech));
assert.ok(!grounded({...sample[0],items:['Server','Client']},speech));
assert.ok(!grounded({...sample[0],type:'metric',title:'99%'},speech));
assert.ok(!grounded({...sample[0],at:9},speech));
assert.deepEqual(matchPhrase(speech,'client SERVER!'),[3]);
assert.deepEqual(matchPhrase(speech,'made up'),[]);
assert.deepEqual(matchPhrase([...speech,...speech],'server'),[4,4]);
const photos=imageTrack([{...photo,at:2}],[{from:0,length:30},{from:180,length:150}]);
assert.equal(photos[0].start,30);
assert.equal(photoScene(photos,100).cue.type,'image');
assert.equal(photoScene(photos,162),undefined);
assert.ok(!autoCues(casual.filter(w=>w.text!=='sky')).some(c=>c.type==='odds'));
console.log('Spoken phrase matching, grounding and photo timing after cuts passed');

import {embedThumbnail,thumbnail} from './thumbnail.mjs';
import {saveThumbnail} from './download.mjs';
import {mkdtempSync,copyFileSync,readFileSync,rmSync} from 'node:fs';
import sharp from 'sharp';
const coverTest=mkdtempSync('.cache/cover-test-');
try{
  const path=coverTest+'/preview-1234abcd.mp4';
  copyFileSync('docs/motion.mp4',path);
  const auto=await thumbnail(path);
  assert.equal((await sharp(auto).metadata()).format,'jpeg');
  await embedThumbnail(path,900,69);
  const bytes=await thumbnail(path);
  assert.ok(!bytes.equals(auto));
  const name=saveThumbnail(path,bytes,coverTest);
  assert.equal(name,'Zynsta-1234abcd.jpg');
  assert.ok(bytes.equals(readFileSync(coverTest+'/'+name)));
  assert.throws(()=>saveThumbnail(path,auto,coverTest),{code:'EEXIST'});
  console.log('Auto cover, embedded JPEG and exclusive Downloads copy passed');
}finally{rmSync(coverTest,{recursive:true,force:true})}

import {renderKey,stamp,remember,previousRender} from './render-cache.mjs';
const cacheTest=mkdtempSync('.cache/export-test-');
try{
  mkdirSync(cacheTest+'/media');
  writeFileSync(cacheTest+'/media/video.mp4','source');
  const samplePlan={opts:{coverFrame:null},words:speech,cues:[],clips:[{from:0,length:60}]};
  const key=renderKey(cacheTest,samplePlan);
  samplePlan.opts.coverFrame=14;
  assert.equal(renderKey(cacheTest,samplePlan),key);
  assert.notEqual(renderKey(cacheTest,{...samplePlan,words:[]}),key);
  assert.notEqual(renderKey(cacheTest,{...samplePlan,opts:{captions:false}}),key);
  assert.notEqual(renderKey(cacheTest,{...samplePlan,cues:sample}),key);
  writeFileSync(cacheTest+'/media/video.mp4','changed source');
  assert.notEqual(renderKey(cacheTest,samplePlan),key);
  const file='preview-1234abcd.mp4';
  writeFileSync(cacheTest+'/'+file,'complete');
  remember(cacheTest+'/last-render.json',{key,file,stamp:stamp(cacheTest+'/'+file)});
  assert.equal(previousRender(cacheTest,key).file,file);
  writeFileSync(cacheTest+'/'+file,'incomplete');
  assert.equal(previousRender(cacheTest,key),null);
  rmSync(cacheTest+'/'+file);
  assert.equal(previousRender(cacheTest,key),null);
  console.log('Render reuse, thumbnail changes, media and edit invalidation passed');
}finally{rmSync(cacheTest,{recursive:true,force:true})}

import {timedClips,renderFps,canvasSize} from './src/render-timing.mjs';
const cuts=[{from:0,length:61},{from:120,length:53},{from:221,length:45}];
for(const fps of [renderFps({}),renderFps({quickExport:true})]){
 const timed=timedClips(cuts,fps);
 assert.equal(timed.reduce((s,c)=>s+c.length,0),Math.round(159*fps/30));
 assert.equal(timed[2].output,114);
 assert.ok(Math.abs(timed[2].trim*30/fps-221)<=1);
}
console.log('Full and draft timing across silence cuts passed');
for(const [ratio,width,height] of [['9:16',1080,1920],['4:5',1080,1350],['1:1',1080,1080],['16:9',1920,1080]]){
 assert.deepEqual(canvasSize(ratio),{ratio,width,height});
 assert.equal(width*2/3%2+height*2/3%2,0);
}
assert.deepEqual(canvasSize('invalid'),canvasSize('9:16'));
assert.equal(canvasSize().ratio,'9:16');

// A failed save must leave the previous file usable and remove its scratch file.
import {readdirSync} from 'node:fs';
const saveTest=mkdtempSync('.cache/save-test-');
try{
 const path=saveTest+'/settings.json';
 remember(path,{aspect:'1:1'});
 assert.throws(()=>remember(path,{invalid:1n}));
 assert.deepEqual(JSON.parse(readFileSync(path)),{aspect:'1:1'});
 mkdirSync(saveTest+'/blocked');
 assert.throws(()=>remember(saveTest+'/blocked',{test:true}));
 assert.deepEqual(readdirSync(saveTest).sort(),['blocked','settings.json']);
 console.log('Interrupted save protection passed');
}finally{rmSync(saveTest,{recursive:true,force:true})}

// Exercise permanent deletion only inside a disposable project and fake HOME.
import {previewRemoval,confirmRemoval} from './trash.mjs';
import {existsSync,symlinkSync} from 'node:fs';
{
 const cwd=process.cwd(),home=process.env.HOME;
 const temp=mkdtempSync(cwd+'/.cache/delete-test-');
 try{
  process.chdir(temp);
  process.env.HOME=process.cwd();
  const id='take-test',ids=[id],folder='projects/'+id;
  const file='preview-1234abcd.mp4',copy='Downloads/Zynsta-1234abcd.mp4';
  const source=process.cwd()+'/input/abcd1234-source.mov';
  for(const dir of [folder+'/media','Downloads','input'])mkdirSync(dir,{recursive:true});
  writeFileSync(source,'import');
  writeFileSync(folder+'/review.json',JSON.stringify({source}));
  writeFileSync('projects/latest',folder);
  writeFileSync(folder+'/'+file,'sample');
  writeFileSync(copy,'sample');
  assert.throws(()=>previewRemoval(id,'../outside',ids));
  const plan=previewRemoval(id,file,ids);
  assert.equal(plan.extra.length,1);
  assert.ok(existsSync(folder+'/'+file));
  confirmRemoval(id,{token:plan.token,selected:[]},ids);
  assert.ok(!existsSync(folder+'/'+file)&&existsSync(copy)&&existsSync(source));
  assert.throws(()=>confirmRemoval(id,{token:plan.token,selected:[]},ids));
  writeFileSync(folder+'/'+file,'sample');
  const stale=previewRemoval(id,file,ids);
  writeFileSync(folder+'/'+file,'changed');
  assert.throws(()=>confirmRemoval(id,{token:stale.token,selected:[0]},ids));
  writeFileSync(folder+'/'+file,'sample');
  writeFileSync('outside','preserve');
  symlinkSync(process.cwd()+'/outside',folder+'/media/link');
  const project=previewRemoval(id,null,ids);
  assert.equal(project.extra.length,2);
  confirmRemoval(id,{token:project.token,selected:[0,1]},ids);
  for(const p of [source,folder,copy,'projects/latest'])assert.ok(!existsSync(p));
  assert.ok(existsSync('outside'));
  console.log('Permanent removal, optional copies, changed files and link isolation passed');
 }finally{
  process.chdir(cwd);
  if(home===undefined)delete process.env.HOME;else process.env.HOME=home;
  rmSync(temp,{recursive:true,force:true});
 }
}

const storyboardWords=['snow','mountains','water','lake'].map((text,i)=>({text,timestamp:[i*3,i*3+1]}));
const storyResult=await suggest(storyboardWords,14,'Landscape',async(bin,args,{cwd})=>{
  assert.ok(JSON.parse((await import('node:fs')).readFileSync(cwd+'/schema.json')).required.includes('shots'));
  writeFileSync(cwd+'/plan.json',JSON.stringify({cues:[],shots:[
    {index:0,phrase:'snow mountains',query:'snow mountains'},
    {index:1,phrase:'mountains',query:'mountains'},
    {index:2,phrase:'ocean',query:'ocean'},
    {index:3,phrase:'lake',query:'lake'}
  ]}));
},[],true);
assert.deepEqual(storyResult.shots.map(s=>s.at),[0,9]);
const {findPhoto}=await import('./images.mjs');
const candidate={url:'https://example.org/photo.jpg',foreign_landing_url:'https://example.org/source',license:'cc0',id:'ok'};
const searchMock=async url=>{
  assert.equal(new URL(url).searchParams.get('q'),'snow mountains');
  return {ok:true,json:async()=>({results:[
    {...candidate,license:'by',url:'https://example.org/by'},
    {...candidate,mature:true,url:'https://example.org/mature'},
    {...candidate,id:'used',url:'https://example.org/used'},candidate
  ]})};
};
const imports=[];
const found=await findPhoto('.', 'snow mountains',['used'],searchMock,async(dir,req,url)=>{
  imports.push(url);return photo.items[0];
});
assert.deepEqual(imports,[candidate.url]);
assert.equal(found.source,candidate.foreign_landing_url);
console.log('Storyboard phrase timing, spacing, search filtering and source retention passed');

import {autoEdit,arrangeScenes} from './auto-edit.mjs';
const autoDir=mkdtempSync('.cache/auto-test-');
try{
 mkdirSync(autoDir+'/media');
 const assets=['a'.repeat(20),'b'.repeat(20),'c'.repeat(20)];
 for(const id of assets)await sharp({create:{width:48,height:30,channels:3,background:'#aa2255'}}).webp().toFile(autoDir+'/media/'+id+'.webp');
 const words=['snow','mountains','a','lake','search','online','download','files'].map((text,i)=>({text,timestamp:[Math.floor(i/2)*5+i%2,Math.floor(i/2)*5+i%2+.4]}));
 const config={words,duration:20,dir:autoDir,assets,clips:[{from:0,length:600}],existing:[]};
 let folder;
 const result=await autoEdit({...config,run:async(bin,args,{cwd},prompt)=>{
   folder=cwd;
   assert.equal(args.filter(a=>a==='--image').length,3);
   assert.ok(prompt.includes('1-based attachment'));
   for(let n=1;n<=3;n++)assert.equal((await sharp(cwd+'/photo-'+n+'.jpg').metadata()).format,'jpeg');
   writeFileSync(cwd+'/plan.json',JSON.stringify({
     matches:[{photo:2,phrase:'snow mountains',at:.1},{photo:1,phrase:'a lake',at:5},
       {photo:3,phrase:'missing words',at:10},{photo:2,phrase:'download files',at:15},{photo:4,phrase:'search online',at:10}],
     cues:[{at:10,type:'search',title:'search online',items:[]},{at:0,type:'search',title:'snow',items:[]}]
   }));
 }});
 assert.equal(result.fallback,false);
 assert.equal(existsSync(folder),false);
 assert.deepEqual(result.unused,[assets[2]]);
 assert.deepEqual(result.cues.slice(0,2).map(c=>[c.at,c.items[0]]),[[0,assets[1]],[5,assets[0]]]);
 assert.equal(result.cues[2].type,'search');
 const shortened=arrangeScenes({...config,clips:[{from:0,length:45},{from:150,length:450}],matches:result.cues.slice(0,2)});
 assert.equal(shortened.filter(c=>c.type==='image').length,1);
 const offline=await autoEdit({...config,existing:[photo],run:async()=>{throw Error('Offline')}});
 assert.ok(offline.fallback);
 assert.deepEqual(offline.cues[0],photo);
 assert.ok(offline.cues.some(c=>c.type==='search'));
 assert.deepEqual(offline.unused,assets);
 console.log('Batch image inputs, matching, timing after cuts, cleanup and offline fallback passed');
}finally{rmSync(autoDir,{recursive:true,force:true})}
import {revealTimes} from './src/overlays.mjs';
assert.deepEqual(revealTimes(sample[0],speech,3.35),[1,2]);
assert.equal(revealTimes({...sample[0],items:['Server','Client']},speech,3.35),undefined);
console.log('Narration-timed diagram reveals passed');

import {captionWords,completeCues,speechCard} from './src/speech.mjs';
const narrationWords=['the','computer','understands.','Upload','then','edit','and','save.'].map((text,i)=>({text,timestamp:[i*.4,i*.4+.3]}));
const rawCues=[
 {type:'terminal',at:0,title:'My heading',items:[]},
 {type:'flow',at:1.2,title:'',items:['Upload','edit','save']},
 {...photo,at:4.5}
];
const filled=completeCues(rawCues,narrationWords);
assert.equal(filled[0].title,'My heading');
assert.deepEqual(filled[0].items,['the computer understands']);
assert.equal(filled[1].title,'Upload');
assert.deepEqual(filled[1].items,rawCues[1].items);
assert.deepEqual(filled[2],rawCues[2]);
assert.deepEqual(completeCues(validCues(filled,8),narrationWords),filled);
const corrected=narrationWords.map(w=>w.text==='computer'?{...w,text:'machine'}:w);
assert.deepEqual(completeCues(filled,corrected)[0].items,['the machine understands']);
assert.equal(speechCard(filled[0],corrected,1.2).description,'the machine understands.');
assert.equal(speechCard({...filled[1],at:7},corrected).card.title,'');
assert.equal(speechCard({...filled[1],at:2},corrected).card.title,'edit');
assert.deepEqual(captionWords(corrected).map(w=>w.phrase),[0,0,0,1,1,1,1,1]);
assert.deepEqual(captionWords(corrected).map(w=>w.text),corrected.map(w=>w.text));
assert.equal(captionWords([corrected[0],corrected[5]])[1].phrase,1);
assert.deepEqual(captionWords([{...corrected[0],phrase:8}])[0].phrase,8);
console.log('Automatic card text, timing changes, overrides, silent gaps and subtitle phrases passed');

import {sceneTrack,sceneAt} from './src/sequence.mjs';
import {lessonCues} from './lessons.mjs';
const directedOpts={look:'technical',intensity:3,graphics:true};
const sceneClips=[{from:0,length:60},{from:120,length:600}];
const sequenceInput=[
 {...photo,at:0},{at:1,type:'tokens',title:'text',items:[]},
 {at:7,type:'compare',title:'options',items:['red','blue']},
 {at:12,type:'list',title:'ideas',items:['apple','pear'],layout:'presenterTop'}
];
const directedTrack=sceneTrack(validCues(sequenceInput,24),sceneClips,directedOpts);
assert.equal(directedTrack.length,3);
assert.equal(directedTrack[0].length,132);
assert.equal(directedTrack[1].start,150);
assert.equal(sceneAt(directedTrack,142),null);
assert.equal(sceneAt(directedTrack,238).layout,'canvas');
assert.equal(sceneAt(directedTrack,299).neighbour,'canvas');
assert.equal(sceneAt(directedTrack,300).neighbour,'canvas');
assert.equal(sceneAt(directedTrack,324).layout,'presenterTop');
assert.equal(sceneTrack(sequenceInput,sceneClips,{...directedOpts,graphics:false}).length,1);
assert.notEqual(sceneTrack(sequenceInput,sceneClips,{...directedOpts,intensity:1})[1].layout,'canvas');
assert.equal(lessonCues(speech).length,0);
const lessonWords='what language does an LLM understand it breaks down text into words and every token has an id and a list of numbers then attention and prediction the sky is blue or the sky is red'.split(' ').map((text,i)=>({text,timestamp:[i,i+.5]}));
const localPlan=await autoEdit({words:lessonWords,duration:42,existing:[],assets:[],clips:[{from:0,length:1260}],intensity:3,look:'technical',local:true,run(){throw Error('unexpected model call')}});
assert.equal(localPlan.fallback,false);
assert.ok(localPlan.cues.some(c=>c.type==='choices'&&c.items.join(' ')==='blue red'));
assert.ok(localPlan.cues.some(c=>c.type==='identifiers'));
assert.ok(localPlan.cues.every(c=>lessonWords.some(w=>w.timestamp[0]===c.at)));
console.log('Director cuts, transitions, layout overrides, photo priority and local lesson matching passed');
const layoutPlan=await autoEdit({dir:'.',words:speech,duration:12,assets:[],existing:[],look:'story',intensity:2,clips:[{from:0,length:360}],
 run:async(bin,args,{cwd},prompt)=>{
   const schema=JSON.parse(readFileSync(cwd+'/schema.json')).properties.cues.items;
   assert.ok(schema.required.includes('layout'));
   assert.ok(schema.properties.layout.enum.includes('canvas'));
   assert.ok(prompt.includes('coherent story video'));
   writeFileSync(cwd+'/plan.json',JSON.stringify({cues:[{...sample[0],layout:'presenterTop'}]}));
 }});
assert.equal(layoutPlan.fallback,false);
assert.equal(layoutPlan.cues[0].layout,'presenterTop');
assert.equal(validCues([{...sample[0],layout:'other'}],12)[0].layout,undefined);
console.log('Structured AI layout planning and validation passed');

import {Readable} from 'node:stream';
import {execFileSync} from 'node:child_process';
import {resolve} from 'node:path';
import {importMusic,musicSettings} from './music.mjs';
import {musicGain,speechPassages} from './src/music.mjs';
const musicTest=mkdtempSync('.cache/music-test-');
try{
 mkdirSync(musicTest+'/media');
 // A one-second silent PCM file exercises the real local decoder and loop boundary.
 const wav=Buffer.alloc(32044);
 wav.write('RIFF');wav.writeUInt32LE(wav.length-8,4);wav.write('WAVEfmt ',8);
 wav.writeUInt32LE(16,16);wav.writeUInt16LE(1,20);wav.writeUInt16LE(1,22);
 wav.writeUInt32LE(16000,24);wav.writeUInt32LE(32000,28);wav.writeUInt16LE(2,32);
 wav.writeUInt16LE(16,34);wav.write('data',36);wav.writeUInt32LE(wav.length-44,40);
 const request=bytes=>Object.assign(Readable.from([bytes]),{headers:{'content-length':bytes.length}});
 const music=await importMusic(musicTest,request(wav),'sample.wav',4,{});
 assert.deepEqual(music,{file:music.file,name:'sample.wav',volume:12,fade:3,duck:true});
 const path=resolve(musicTest,'media',music.file);
 const probe=execFileSync('./ffprobe',['-v','error','-show_entries','format=duration','-of','json',path],
   {cwd:resolve('node_modules/@remotion/compositor-darwin-arm64')});
 assert.ok(Number(JSON.parse(probe).format.duration)>=4);
 await assert.rejects(importMusic(musicTest,request(Buffer.from('invalid')),'bad.mp3',4,{}),/Could not read/);
 assert.throws(()=>musicSettings(musicTest,{file:'../'+music.file}),/missing/);
 assert.equal(musicSettings(musicTest,{...music,volume:180}).volume,100);
 const parts=[{from:0,length:90},{from:150,length:210}];
 const passages=speechPassages([{timestamp:[3.5,4]},{timestamp:[6,6.4]},{timestamp:[6.5,7]}],parts);
 assert.deepEqual(passages,[{from:4,to:5}]);
 for(const fps of [15,30]){
   const gain=(time,overrides={})=>musicGain({...music,...overrides},Math.round(time*fps),fps,10*fps,passages);
   assert.equal(gain(0),0);
   assert.equal(gain(10-1/fps),0);
   assert.ok(gain(1)>0&&gain(1)<gain(2));
   assert.equal(gain(3),.12);
   assert.equal(gain(4),.12*.6);
   assert.equal(gain(4,{duck:false}),.12);
   assert.equal(gain(6),.12);
   assert.equal(gain(0,{fade:0}),.12);
   assert.equal(gain(3,{volume:0}),0);
 }
 writeFileSync(musicTest+'/media/video.mp4','video');
 const key=track=>renderKey(musicTest,{opts:{music:track},clips:parts,cues:[]});
 assert.notEqual(key(music),key(null));
 assert.notEqual(key(music),key({...music,fade:0}));
 const originalKey=key(music);
 writeFileSync(path,'replacement');
 assert.notEqual(key(music),originalKey);
}finally{rmSync(musicTest,{recursive:true,force:true})}
console.log('Background music import, loops, fades, speech levels and cache checks passed');
