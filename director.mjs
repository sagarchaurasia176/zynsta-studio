import {lessons,layouts} from './src/sequence.mjs';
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

export const types=[...lessons,...storyTypes,...sections,'upload','download','editing','search','image','flow','network','metric','terminal','title','compare','list','tokens','bars'];
export function validCues(cues,duration){
  if(!Array.isArray(cues)||cues.length>150)throw Error('Check motion plan length');
  return cues.map(({at,type,title,items=[],autoTitle,autoItems,layout})=>{
    if(!Number.isFinite(at)||at<0||at>=duration||!types.includes(type)||typeof title!=='string'||title.length>54||
      !Array.isArray(items)||items.length>4||items.some(x=>typeof x!=='string'||x.length>32))
      throw Error('Check card time, type and text');
    if(type==='image'&&(items.length!==1||! /^[a-f0-9]{20}$/.test(items[0])))throw Error('Invalid image reference');
    return {at,type,title,items,...(layouts.includes(layout)?{layout}:{}),...(autoTitle===true?{autoTitle:true}:{}),...(autoItems===true&&type!=='image'?{autoItems:true}:{})};
  }).sort((a,b)=>a.at-b.at);
}
// Use these terms to recognize concepts, never to fill in missing steps.
const topics=[
 [/^(llms?|transformers?|attention|neural|gpt|ai)$/,'network'],
 [/^embeddings?$/,'bars'],
 [/^(upload|import|download|publish|deploy|export|edit|render|transcrib|tokeniz|process|trim|build|save|solve|fix)/,'flow'],
 [/^(api|agent|video|file|audio|token|server|instruction|rule|caption|subtitle|script|tool|cost|database|model|user|image|clip|problem|product|step|result|payment|fee|service|client|response|request|solution|word|layer|piece|chunk)s?$/,'list'],
 [/^(hosting|dashboard|storage|ssd|computer|code|codebase|python|javascript|typescript|sql|docker|rag|paying|spending|pricing|money|subscription|preview|prompt|brief|text|input|output|software|hardware|system|context|search|process|cloud|local|codex|chatgpt|claude|ollama|github|remotion|linkedin|whisper)$/,'list'],
];
const topic=word=>topics.find(([re])=>re.test(word.toLowerCase()))?.[1];
export function autoCues(words){
  const cues=[];
  const text=words.map(w=>w.text.trim()).join(' ');
  const matches=[/ask.*chatgpt|enter a prompt/i,/tokeniz|called tokens/i,/embeddi/i,/transformer layers?/i,/attention mechanism|self.attention/i,/probabilities|next.token prediction/i,/process repeats|generat.*response/i];
  const sky=/\bsky\b.{0,30}\bblue\b/i.test(text);
  if(sky&&matches.filter(re=>re.test(text)).length>=3){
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
  if(sky&&/\b(?:llms?|lmms?|language models?)\b/i.test(text)&&/\b(?:tokens?|pieces?|chunks?)\b/i.test(text)&&/next (word|token)/i.test(text)){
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
  const clean=words.map(w=>w.text.trim().replace(/^[("“]+|[,.!?;:”)]+$/g,''));
  let last=-Infinity;
  for(let i=0;i<words.length;i++){
    const at=words[i].timestamp[0],key=clean[i];
    if(!Number.isFinite(at)||at-last<4.2)continue;
    const context=clean.slice(Math.max(0,i-4),i+6).join(' ');
    if(/\b(no|never|not|without|avoid|cannot|maybe|might|could)\b|n['’]t\b/i.test(context))continue;
    if(/^\d{1,3}%$/.test(key)&&Number(key.slice(0,-1))<=100){
      cues.push({at,type:'metric',title:key,items:[]});last=at;continue;
    }
    const action=/^upload/i.test(key)?'upload':/^download/i.test(key)?'download':
      /^search/i.test(key)?'search':/^(edit|trim|timeline)/i.test(key)?'editing':null;
    const style=topic(key)||action;
    if(!style)continue;
    // Stay inside one spoken sentence. Never invent dashboard steps, prices,
    // implementation details or a specific example from a lone keyword.
    const items=[];
    let sequence=false;
    for(let j=i;j<words.length&&j<i+18;j++){
      const start=words[j].timestamp[0];
      if(!Number.isFinite(start)||start-at>5||(j>i&&start-(words[j-1].timestamp[1]??words[j-1].timestamp[0])>2.5))break;
      if(/^(then|next|finally)$/i.test(clean[j]))sequence=true;
      if(topic(clean[j])&&clean[j].length<=16&&!items.some(x=>x.toLowerCase()===clean[j].toLowerCase()))items.push(clean[j]);
      if(items.length===3||/[.!?]$/.test(words[j].text.trim()))break;
    }
    if(items.length>=2){
      const type=sequence?'flow':'list';
      cues.push({at,type,title:'',items});
    }else if(action&&key.length<=32){
      cues.push({at,type:action,title:key,items:[]});
    }else if(style==='network'||style==='bars'){
      cues.push({at,type:style,title:key,items:[]});
    }else continue;
    last=at;
  }
  return cues;
}
