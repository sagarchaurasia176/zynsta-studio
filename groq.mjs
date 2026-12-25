import {readFileSync} from 'node:fs';

export async function groq(audio,key,request=fetch) {
  if (!key) throw Error('Missing API key');
  const body = new FormData();
  body.append('file', new Blob([readFileSync(audio)],{type:'audio/wav'}),'speech.wav');
  body.append('model','whisper-large-v3');
  body.append('language','en');
  body.append('prompt',readFileSync('vocabulary.txt','utf8').trim());
  body.append('response_format','verbose_json');
  body.append('timestamp_granularities[]','word');
  const res = await request('https://api.groq.com/openai/v1/audio/transcriptions',{
    method:'POST',headers:{Authorization:'Bearer '+key},body,redirect:'error',signal:AbortSignal.timeout(90000)
  });
  if (!res.ok) throw Error('Groq HTTP '+res.status);
  const {text,words}=await res.json();
  if (!Array.isArray(words)||!words.length||typeof text!=='string') throw Error('Missing transcript or word timing');
  const chunks=words.map(({word,start,end})=>{
    if (!word?.trim() || !Number.isFinite(start)||!Number.isFinite(end)||start<0||end<start)
      throw Error('Invalid word timing');
    return {text:word.trim(),timestamp:[start,end]};
  });
  return {text,chunks};
}
