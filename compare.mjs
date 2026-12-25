import {groq} from './groq.mjs';
import {readFileSync,writeFileSync} from 'node:fs';
const dir=process.argv[2];
if (!/^projects\/take-[a-zA-Z0-9]+$/.test(dir)) throw Error('Expected project folder');
const result=await groq(dir+'/speech.wav',readFileSync(0,'utf8').trim());
writeFileSync(dir+'/groq.json',JSON.stringify(result,null,2)+'\n');
console.log(result.text,result.chunks.length);
