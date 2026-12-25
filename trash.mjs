import {existsSync,lstatSync,readFileSync,readdirSync,realpathSync,writeFileSync,unlinkSync} from 'node:fs';
import {resolve,dirname,basename} from 'node:path';
import {homedir} from 'node:os';
import {execFileSync} from 'node:child_process';
import {randomUUID} from 'node:crypto';

const read=p=>JSON.parse(readFileSync(p,'utf8'));
const ordinary=p=>existsSync(p)&&lstatSync(p).isFile();
const version=/^preview-[a-f0-9]{8}\.mp4$/;
const stamp=p=>{const s=lstatSync(p);return [s.dev,s.ino,s.size,s.mtimeMs].join(':')};
const requests=new Map();

function move(path){
  const bin=resolve('.cache/trash-item');
  if(!existsSync(bin)||lstatSync(bin).mtimeMs<lstatSync('Trash.swift').mtimeMs)
    execFileSync('swiftc',['-module-cache-path','.cache/swift','Trash.swift','-o',bin]);
  execFileSync(bin,[path]);
}

export function previewRemoval(id,file,ids){
  if(!ids.includes(id)||!/^take-\w+$/.test(id))throw Error('Unknown project');
  const folder=resolve('projects',id);
  if(realpathSync(folder)!==folder||!lstatSync(folder).isDirectory())throw Error('Invalid project folder');
  const source=read(folder+'/review.json').source;
  const outputs=readdirSync(folder).filter(f=>version.test(f)&&ordinary(folder+'/'+f));
  if(file!==null&&!outputs.includes(file))throw Error('Choose an existing export');
  const target=file===null?folder:resolve(folder,file);
  const extra=[];
  if(file===null&&dirname(source)===resolve('input')&&/^[a-f0-9]{8}-/.test(basename(source))&&
    ordinary(source)&&realpathSync(source)===source&&!ids.some(other=>other!==id&&read('projects/'+other+'/review.json').source===source))
    extra.push({path:source,kind:'Imported copy'});
  const downloads=resolve(homedir(),'Downloads');
  let note='';
  try{
    const names=readdirSync(downloads);
    for(const f of file?[file]:outputs){
      const suffix=f.slice(8,-4);
      const pattern=new RegExp('^Zynsta-(?:LLM-circle-)?'+suffix+'(?: \\(\\d+\\))?\\.mp4$');
      for(const name of names.filter(n=>pattern.test(n))){
        const path=resolve(downloads,name);
        if(!ordinary(path)||realpathSync(path)!==path)continue;
        try{execFileSync('/usr/bin/cmp',['-s',target===folder?resolve(folder,f):target,path]);}
        catch{continue}
        extra.push({path,kind:'Downloads copy'});
      }
    }
  }catch{note='Downloads could not be checked. Copies there will stay in place.'}
  const token=randomUUID();
  const plan={id,file,token,target,name:basename(source),outputs:file?[file]:outputs,extra,note};
  requests.set(token,{plan,stamps:[target,...extra.map(e=>e.path)].map(stamp)});
  setTimeout(()=>requests.delete(token),120000).unref();
  return plan;
}

export function confirmRemoval(id,{token,selected},ids){
  const entry=requests.get(token);
  requests.delete(token);
  if(!entry||entry.plan.id!==id||!Array.isArray(selected))throw Error('Reopen the delete dialog and try again.');
  const {plan,stamps}=entry;
  const {target,extra,file}=plan;
  const paths=[target,...extra.map(e=>e.path)];
  if(paths.some((p,i)=>realpathSync(p)!==p||stamp(p)!==stamps[i]))throw Error('Files changed. Review the selection again.');
  const chosen=extra.filter((e,i)=>selected.includes(i));
  if(chosen.some(e=>e.kind==='Imported copy'&&ids.some(other=>other!==id&&read('projects/'+other+'/review.json').source===e.path)))
    throw Error('Another project now uses this recording.');
  try{move(target)}catch{throw Error('Could not move this item to Trash. Check Mac permissions and SSD access.')}
  if(file===null&&ordinary('projects/latest')&&readFileSync('projects/latest','utf8').trim()==='projects/'+id){
    const next=ids.find(other=>other!==id);
    if(next)writeFileSync('projects/latest','projects/'+next);
    else unlinkSync('projects/latest');
  }
  const kept=[];
  for(const e of chosen){try{move(e.path)}catch{kept.push(e.path)}}
  return {kept};
}
