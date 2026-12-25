import {openPromise} from 'yauzl';
import {randomUUID} from 'node:crypto';
import {basename,extname} from 'node:path';
import {unlinkSync,existsSync} from 'node:fs';
import {receive} from './import.mjs';

const pending=new Map();
export function discard(token){
  const path=pending.get(token);
  if(path && existsSync(path))unlinkSync(path);
  pending.delete(token);
}
export async function storeZip(req,job){
  const token=randomUUID(),path='.cache/'+token+'.zip';
  pending.set(token,path);
  try{await receive(req,path,job);}
  catch(error){discard(token);throw error;}
  setTimeout(()=>discard(token),900000).unref();
  return token;
}
export async function extract(token,index,job){
  const path=pending.get(token);
  if(!path)throw Error('Selection expired. Choose the ZIP again.');
  const zip=await openPromise(path,{autoClose:false}).catch(()=>{throw Error('Cannot read this ZIP. Unzip it in Finder and select the video.')});
  try{
    if(zip.entryCount>20000)throw Error('Too many archive entries. Select the video directly.');
    const clips=[];
    for await(const entry of zip.eachEntry()){
      const name=entry.fileName;
      if(name.split('/').some(s=>s.startsWith('.')||s==='__MACOSX'))continue;
      if(/\.(mp4|mov|m4v|webm|mkv|avi)$/i.test(name) && entry.uncompressedSize>0)clips.push(entry);
    }
    if(!clips.length)throw Error('No video found in this ZIP. Select an MP4, MOV, M4V, WebM, MKV or AVI.');
    if(index===undefined && clips.length>1){
      return {token,choices:clips.map(e=>e.fileName)};
    }
    const entry=clips[index??0];
    if(!entry||!Number.isInteger(index??0))throw Error('Invalid video selection');
    if(entry.isEncrypted())throw Error('Unzip the password-protected video in Finder first.');
    if(entry.uncompressedSize>entry.compressedSize*100)throw Error('Unexpected compression. Select the video directly.');
    const name=basename(entry.fileName);
    const dest='input/'+randomUUID().slice(0,8)+'-'+(Buffer.byteLength(name)>200?'clip'+extname(name):name);
    const stream=await zip.openReadStreamPromise(entry);
    stream.headers={'content-length':entry.uncompressedSize};
    try{await receive(stream,dest,job);}
    catch(e){stream.destroy();if(e.code!=='EEXIST'&&existsSync(dest))unlinkSync(dest);throw e;}
    return {dest};
  }finally{zip.close()}
}
