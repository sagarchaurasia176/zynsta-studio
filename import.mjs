import {extname} from 'node:path';
import {statfsSync} from 'node:fs';
import {open} from 'node:fs/promises';

export const formats='.mp4,.mov,.m4v,.webm,.mkv,.avi,.m4a,.mp3,.wav,.aac,.flac,.ogg,.opus,.caf'.split(',');
export const supported=name=>formats.includes(extname(name).toLowerCase());

export function capacity(size,free){
  if(size===0)throw Error('This file is empty. Choose a downloaded recording.');
  if(size>free)throw Error('Insufficient storage. Available for import: '+(free/1e9).toFixed(2)+' GB. Choose a smaller file or free up space.');
}
export async function receive(req,path,job){
  const total=Number(req.headers['content-length']);
  const available=()=>{
    const {bavail,bsize}=statfsSync('input');
    return Math.max(0,bavail*bsize-1e9);
  };
  const limit=available();
  capacity(total,limit);
  const file=await open(path,'wx');
  let bytes=0,check=0;
  try{
    for await(const chunk of req){
      bytes+=chunk.length;
      capacity(bytes,limit);
      if(bytes>check){
        capacity(chunk.length,available());
        check=bytes+64*1024*1024;
      }
      await file.writeFile(chunk);
      job.message='Importing '+(total?Math.floor(100*bytes/total)+'%':(bytes/1e6).toFixed(1)+' MB');
    }
    capacity(bytes,limit);
    if(Number.isFinite(total)&&total!==bytes)throw Error('Upload interrupted. Select the file again.');
    job.message='Reading audio and video…';
  }finally{await file.close()}
}
