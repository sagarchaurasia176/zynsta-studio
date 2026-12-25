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
