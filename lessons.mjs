// Use the narrated example only when the speaker actually describes it.
// Indexing phrases against words keeps the sequence usable on a different take.
export function lessonCues(words){
 const terms=words.map(w=>w.text.toLowerCase().replace(/[^a-z0-9]+/g,' ').trim());
 const text=terms.join(' ');
 if(!/\btokens?\b/.test(text)||!/(attention|context)/.test(text)||!/sky is/.test(text)||!/predict/.test(text))return [];
 const list=[];
 function add(type,re,title,items=[],after=0){
   const idx=terms.findIndex((_,i)=>words[i].timestamp[0]>=after&&re.test(terms.slice(i,i+9).join(' ')));
   if(idx<0)return after;
   const at=words[idx].timestamp[0];
   if(!Number.isFinite(at)||list.some(c=>Math.abs(at-c.at)<2.4))return after;
   list.push({at,type,title,items});return at;
 }
 add('inquiry',/^what language/,'What language');
 add('languages',/^prompt to ai.{0,30}english or hindi/,'prompt to AI',['English','Hindi']);
 add('binary',/^zero.{0,15}one language/,'zero',['one']);
 const start=add('composer',/^(write any prompt|enter a prompt|type a prompt)/,'prompt');
 const split=add('fragments',/^(text .*words|break.*pieces|words .*pieces|tokenization)/,'text',[],start);
 add('fragments',/^(whole word|part of words)/,'whole word',[],split+3);
 const ids=add('identifiers',/^(each and every token|token).{0,24}\bid\b/,'token',[],split);
 const vectors=add('vectors',/^list of numbers/,'list of numbers',[],ids);
 add('vectors',/^(meanings?|information) .*token/,'information',[],vectors+3);
 const attention=add('connections',/^(other relevant tokens|attention|self attention)/,'context',[],vectors);
 const predict=add('prediction',/^prediction\b/,'prediction',[],attention);
 add('prediction',/^predicting .*next token/,'next token',[],predict+3);
 add('weights',/^more weight/,'weight',[],predict);
 const options=add('choices',/^(the )?sky is blue or (the )?sky is red/,'the sky is',['blue','red'],predict);
 if(options>predict)add('choices',/^comparing/,'comparing',['blue','red'],options+3);
 const select=add('selection',/^select one token/,'one token',[],predict);
 add('cycle',/^repeat again/,'repeat',[],select);
 const recap=add('recap',/^text .*token/,'text',['text','token','numbers'],select+4);
 if(recap>select+4){
   add('connections',/^context/,'context',[],recap+3);
   add('cycle',/^predicting the next token/,'next token',[],recap+7);
 }
 return list.sort((a,b)=>a.at-b.at);
}
