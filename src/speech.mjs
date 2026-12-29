// Group the transcript once for both the player and SRT. Keep explicit phrase
// boundaries and the original word order, including corrections and numbers.
export function captionWords(words){
  if(words.some(w=>w.phrase!=null))return words;
  let phrase=0,count=0,length=0;
  return words.map((word,i)=>{
    const text=word.text.trim(),previous=words[i-1];
    const start=word.timestamp[0],end=previous?.timestamp[1];
    if(previous&&(count>=6||length+text.length+1>38||
       /[.!?]["'”)]?$/.test(previous.text.trim())||
       (count>=3&&/[,;:]$/.test(previous.text.trim()))||
       (Number.isFinite(end)&&start-end>.45))){
      phrase++;count=0;length=0;
    }
    length+=text.length+(count?1:0);count++;
    return {...word,phrase};
  });
}

const tidy=s=>s.trim().replace(/^[,;:]+|[,;:.!?]+$/g,'').trim();
const filler=/^(?:uh|um|basically|actually|whatever|right|okay|you know)$/i;
const join=words=>words.map(w=>w.text.trim()).filter(Boolean).join(' ');
const functionWord=/^(?:a|an|the|on|in|of|to|for|and|then|or|so|but|after|that|this|it|is|are|was|be|they|what|ever|each|every|their|you|your|we|i|know|have|has|which|how|with|from|do|can)$/i;
const detailTypes=['terminal','tokens','flow','compare','list'];

function labels(type,span){
  const text=span.map(w=>tidy(w.text)).filter(Boolean);
  if(type==='terminal'||type==='tokens'){
    const parts=[];
    for(const word of text){
      if(filler.test(word)||/^(?:then|so|and then)$/i.test(word))break;
      if(word.length>32||parts.length===4)break;
      parts.push(word);
    }
    if(type==='terminal'){
      // Don't end a typed excerpt with a hanging pronoun or conjunction.
      while(parts.length>1&&functionWord.test(parts.at(-1)))parts.pop();
      const line=parts.join(' ');
      return line.length<=32?(line?[line]:[]):parts;
    }
    return parts.filter(w=>!functionWord.test(w));
  }
  if(!detailTypes.includes(type))return [];
  if(/\b(no|not|never|without|maybe|might|cannot)\b|n['’]t\b/i.test(join(span)))return [];
  const terms=text.filter(w=>!functionWord.test(w)&&!filler.test(w)&&w.length<=16);
  const unique=terms.filter((w,i)=>terms.findIndex(x=>x.toLowerCase()===w.toLowerCase())===i);
  if(type==='flow'&&!/\b(then|first|next|finally|before|after)\b/i.test(join(span)))return [];
  if(type==='compare'&&!/\b(or|versus|vs|instead|compared|whereas)\b/i.test(join(span)))return [];
  return unique.length>=2?unique.slice(0,type==='compare'?2:3):[];
}

function heading(type,context,span){
  if(type==='metric')return span.map(w=>tidy(w.text)).find(s=>/^\d+(?:\.\d+)?%?$/.test(s))||'';
  const index=span.findIndex(w=>!filler.test(tidy(w.text))&&!/^(then|and|so|or|which|because|they)$/i.test(tidy(w.text)));
  if(index<0)return '';
  span=span.slice(index);
  const anchor=span[0];
  const start=context.indexOf(anchor);
  // Preserve a determiner or short modifier directly before the anchor.
  const before=join(context.slice(0,start)).match(/\b(each and every|the|a|an|your|this)$/i)?.[0];
  const prefix=before?before+' ':'';
  const phrase=[];
  for(const w of span){
    const word=tidy(w.text);
    if(!word||filler.test(word)||/^(then|and|so|or|which|because|they)$/i.test(word))break;
    if((prefix+[...phrase,word].join(' ')).length>32)break;
    phrase.push(word);
    if(before||phrase.length>=4||/[.!?,;:]$/.test(w.text.trim()))break;
  }
  while(phrase.length>1&&functionWord.test(phrase.at(-1)))phrase.pop();
  return phrase.length?prefix+phrase.join(' '):'';
}

export function speechCard(cue,words,until=Infinity){
  const {type,at}=cue;
  const context=words.filter(w=>Number.isFinite(w.timestamp[0])&&w.timestamp[0]>=at-1&&
    w.timestamp[0]<Math.min(at+4.4,until)&&w.text.trim());
  const span=context.filter(w=>w.timestamp[0]>=at||(w.timestamp[1]??w.timestamp[0])>at);
  if(span.length&&span[0].timestamp[0]>at+.9)span.length=0;
  const description=join(span);
  const card={...cue,items:cue.items||[]};
  if(!cue.title?.trim()||cue.autoTitle){
    card.autoTitle=true;
    card.title=heading(type,context,span);
  }
  if(type!=='image'&&(cue.autoItems||!card.items.length)){
    card.autoItems=true;
    card.items=labels(type,span);
  }
  return {card,description};
}

export function completeCues(cues,words){
  return cues.map((cue,i)=>speechCard(cue,words,cues[i+1]?.at).card);
}
