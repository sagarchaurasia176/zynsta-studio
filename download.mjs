import {copyFileSync,constants,writeFileSync} from 'node:fs';
import {homedir} from 'node:os';
import {join,basename} from 'node:path';

export function downloadName(file){
  if(!/^preview-[a-f0-9]+\.mp4$/.test(file))throw Error('Invalid export');
  return file.replace('preview-','Zynsta-');
}
export function saveDownload(path,folder=join(homedir(),'Downloads')){
  const name=downloadName(basename(path));
  copyFileSync(path,join(folder,name),constants.COPYFILE_EXCL);
  return name;
}

import {execFile} from 'node:child_process';
import {promisify} from 'node:util';
import {statSync} from 'node:fs';

export async function revealDownload(file,folder=join(homedir(),'Downloads'),open=promisify(execFile)){
  const path=join(folder,downloadName(file));
  if(!statSync(path).isFile())throw Error('Missing download');
  await open('/usr/bin/open',['-R',path],{timeout:8000});
}

export function saveThumbnail(file,bytes,folder=join(homedir(),'Downloads')){
  const name=downloadName(basename(file)).replace(/\.mp4$/,'.jpg');
  writeFileSync(join(folder,name),bytes,{flag:'wx'});
  return name;
}
