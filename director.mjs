import {sections,storyTypes} from './src/explain.mjs';
import {readFileSync,existsSync,writeFileSync,mkdirSync,statSync} from 'node:fs';
import {execFileSync} from 'node:child_process';

export function track(dir,duration){
  const cache=dir+'/faces.json';
  if(existsSync(cache))return JSON.parse(readFileSync(cache));
  mkdirSync('.cache',{recursive:true});
  if(!existsSync('.cache/faces')||statSync('.cache/faces').mtimeMs<statSync('FaceTrack.swift').mtimeMs)
    execFileSync('swiftc',['-module-cache-path','.cache/swift','FaceTrack.swift','-o','.cache/faces']);
  const points=JSON.parse(execFileSync('.cache/faces',[dir+'/media/video.mp4',String(duration)]));
  writeFileSync(cache,JSON.stringify(points));
  return points;
}

export const types=[...storyTypes,...sections,'image','flow','network','metric','terminal','title','compare','list','tokens','bars'];
export function validCues(cues,duration){
  if(!Array.isArray(cues)||cues.length>150)throw Error('Check motion plan length');
  return cues.map(({at,type,title,items=[]})=>{
    if(!Number.isFinite(at)||at<0||at>=duration||!types.includes(type)||typeof title!=='string'||title.length>54||
      !Array.isArray(items)||items.length>4||items.some(x=>typeof x!=='string'||x.length>32))
      throw Error('Check card time, type and text');
    if(type==='image'&&(items.length!==1||! /^[a-f0-9]{20}$/.test(items[0])))throw Error('Invalid image reference');
    return {at,type,title,items};
  }).sort((a,b)=>a.at-b.at);
}
const presets=[
  [/^(llms?|lmms?|transformers?|attention|neural|gpt|ai)$/,'network','Neural network'],
  [/^(tokenization|tokens?|tokenize)$/,'tokens','Tokenization',['Text','→','Tokens']],
  [/^embeddings?$/,'bars','Vector embeddings',['Token','Vector']],
  [/^rag$/,'flow','Retrieval augmented generation',['Search','Context','Answer']],
  [/^apis?$/,'flow','API request',['Client','Server','Response']],
  [/^docker$/,'list','Inside a container',['Application','Dependencies','Runtime']],
  [/^(code|coding|python|javascript|typescript|sql)$/,'terminal','Code'],
  [/^(database|databases)$/,'flow','Database query',['Query','Database','Results']],
  [/^(codex|chatgpt|claude|ollama|github|remotion|linkedin|whisper)$/,'title',''],
  [/^(versus|vs)$/,'compare','Comparison'],
  [/^\d+(\.\d+)?(%|x|k|m)?$/,'metric',''],
];
// Prefer a narrated action or relationship over an isolated technology name.
const ideas=[
 [/^upload\w* .{0,32}(video|clip|file)\b/,'flow','Import',['File','Upload','Dashboard']],
 [/^(video edit|edit\w* .{0,18}(video|clip))/,'flow','Video editing',['Footage','Edit','Preview']],
 [/^(instruction|rules|brief)\w*\b/,'flow','Instructions',['Brief','Agent','Action']],
 [/^(ai )?agents?\b/,'flow','Agent workflow',['Task','Agent','Result']],
 [/^(servers?|hosting)\b/,'flow','Hosting',['Request','Server','Response']],
 [/^(paying|spending|costs?|pricing|fees?|subscription)\b/,'flow','Service costs',['Service','Bill','Payment']],
 [/^(ssd|storage|hard drive)\b/,'flow','Storage',['Files','Drive']],
 [/^(code ?base|project files)\b/,'list','Project structure',['Source code','Project files']],
 [/^(transcri|subtitl|caption)/,'flow','Speech to text',['Speech','Text','Captions']],
 [/^(deploy|publish)/,'flow','Release',['Build','Publish']],
 [/^(downloading|download|export)/,'flow','Output',['Project','Export','File']],
 [/^(solve|solving|fix)\b.{0,36}problem/,'flow','Problem solving',['Problem','Options','Solution']],
];
export function autoCues(words){
  const cues=[];
  const text=words.map(w=>w.text.trim()).join(' ');
  const matches=[/ask.*chatgpt|enter a prompt/i,/tokeniz|called tokens/i,/embeddi/i,/transformer layers?/i,/attention mechanism|self.attention/i,/probabilities|next.token prediction/i,/process repeats|generat.*response/i];
  if(matches.filter(re=>re.test(text)).length>=3){
    let last=-1;
    for(let k=0;k<words.length;k++){
      const phrase=words.slice(k,k+5).map(w=>w.text.trim()).join(' ');
      const section=matches.findIndex((re,n)=>n>last&&re.test(phrase));
      if(section<0)continue;
      last=section;
      const start=words[k].timestamp[0];
      if(Number.isFinite(start))cues.push({at:start,type:sections[section],title:sections[section],items:[]});
    }
    return cues;
  }
  // A conversational walkthrough can describe tokenization without naming it.
  if(/\b(?:llms?|lmms?|language models?)\b/i.test(text)&&/\b(?:tokens?|pieces?|chunks?)\b/i.test(text)&&/next (word|token)/i.test(text)){
    const key=words.map(w=>w.text.trim().toLowerCase().replace(/[^a-z ]/g,''));
    const locate=(re,after=0)=>words.find((w,i)=>w.timestamp[0]>=after&&re.test(key.slice(i,i+3).join(' ')))?.timestamp[0];
    const add=(at,type)=>{
      if(!Number.isFinite(at)||at<(cues.at(-1)?.at??-3)+1.65)return;
      cues.push({at,type,title:type,items:[]});
    };
    add(0,'overview');
    add(locate(/^(type|enter|prompt|write)\b/),'typing');
    add(locate(/^(divid|break|split|tokeniz)/),'split');
    add(locate(/^(piece|token|chunk)/),'pieces');
    const model=locate(/^(model|llm|lmm)\b/,(cues.at(-1)?.at??0)+1.8);
    const next=locate(/^next (word|token)/);
    if(model<next-1.8)add(model-.35,'stack');
    if(model<next-5)add((model+next)/2,'context');
    add(next,'odds');
    const end=words.at(-1).timestamp[1];
    if(end-next>5.5)add(next+3.4,'append');
    if(end-next>9)add(next+7,'loop');
    if(cues.length>=3)return cues;
    cues.length=0;
  }
  const clean=i=>words[i]?.text.trim().replace(/^[^\w]+|[,.!?;:]+$/g,'')||'';
  const tokens=words.map((_,i)=>clean(i).toLowerCase());
  const seen=new Map();
  words.forEach((w,i)=>{
    const at=w.timestamp[0],key=clean(i);
    if(!Number.isFinite(at)||at<(cues.at(-1)?.at??-5)+4.2||key.length>30)return;
    const phrase=tokens.slice(i,i+8).join(' ');
    const idea=ideas.find(([re])=>re.test(phrase));
    if(idea){
      const [,type,title,items]=idea;
      if(at-(seen.get(title)??-Infinity)<16)return;
      seen.set(title,at);
      cues.push({at,type,title,items});
      return;
    }
    const rule=presets.find(([re])=>re.test(key.toLowerCase()));
    if(!rule||rule[1]==='title')return;
    const [,type,name,parts]=rule;
    let items=parts||[],title=name||key;
    if(type==='network')title=/^llms?$/i.test(key)?'Large language model':key;
    if(type==='terminal')title=key;
    if(type==='compare')items=[clean(i-1),clean(i+1)];
    if(type==='metric'&&/^percent$/i.test(clean(i+1)))title+='%';
    cues.push({at,type,title,items});
  });
  return cues.filter(c=>c.type!=='title');
}
