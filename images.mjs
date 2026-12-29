import {get} from 'node:https';
import {lookup} from 'node:dns/promises';
import {BlockList} from 'node:net';
import {randomBytes} from 'node:crypto';
import sharp from 'sharp';

const blocked=new BlockList();
for(const entry of ['0.0.0.0/8','10.0.0.0/8','100.64.0.0/10','127.0.0.0/8','169.254.0.0/16','172.16.0.0/12','192.0.0.0/24','192.0.2.0/24','192.88.99.0/24','192.168.0.0/16','198.18.0.0/15','198.51.100.0/24','203.0.113.0/24','224.0.0.0/3']){
 const [address,bits]=entry.split('/');
 blocked.addSubnet(address,Number(bits));
}
async function bytes(stream){
 const chunks=[];
 let size=0;
 for await(const chunk of stream){
  size+=chunk.length;
  if(size>10*1024*1024)throw Error('Choose an image under 10 MB.');
  chunks.push(chunk);
 }
 return Buffer.concat(chunks);
}
export async function download(link,redirects=0){
 const url=new URL(link);
 if(url.protocol!=='https:'||url.port||url.username||url.password||redirects>3)throw Error('Use a direct public HTTPS image link.');
 // Pin the verified IPv4 address for each hop, preserving TLS hostname checks.
 const {address}=await lookup(url.hostname,{family:4});
 if(blocked.check(address))throw Error('Private addresses are blocked.');
 const res=await new Promise((resolve,reject)=>{
  get(url,{agent:false,family:4,lookup:(_h,_o,cb)=>cb(null,address,4),signal:AbortSignal.timeout(12000)},resolve).on('error',reject);
 });
 if(res.statusCode!==200){
  res.destroy();
  if([301,302,303,307,308].includes(res.statusCode)&&res.headers.location)
   return download(new URL(res.headers.location,url),redirects+1);
  throw Error('Site refused the request. Choose a local image.');
 }
 return bytes(res);
}
export async function importImage(dir,req,link){
 const data=link?await download(link):await bytes(req);
 const img=sharp(data,{limitInputPixels:32000000});
 const info=await img.metadata();
 if(!['jpeg','png','webp'].includes(info.format)||info.pages>1)throw Error('Choose a still JPEG, PNG or WebP.');
 const id=randomBytes(10).toString('hex');
 await img.rotate().resize(1600,1600,{fit:'inside',withoutEnlargement:true}).webp({quality:90}).toFile(dir+'/media/'+id+'.webp');
 return id;
}

export async function findPhoto(dir,query,skip=[],search=fetch,store=importImage){
 if(typeof query!=='string'||!query.trim()||query.length>54||!Array.isArray(skip))throw Error('Invalid search');
 const params=new URLSearchParams({q:query,license:'cc0,pdm',mature:'false',page_size:'10'});
 const response=await search('https://api.openverse.org/v1/images/?'+params,{signal:AbortSignal.timeout(12000)});
 if(!response.ok)throw Error('Search unavailable');
 const {results}=await response.json();
 const candidates=results.filter(r=>['cc0','pdm'].includes(r.license)&&!r.mature&&
   /^https:\/\//.test(r.url)&&/^https:\/\//.test(r.foreign_landing_url)&&!skip.includes(r.id));
 for(const r of candidates.slice(0,3)){
   try{
     const asset=await store(dir,null,r.url);
     return {asset,id:r.id,source:r.foreign_landing_url,license:r.license,creator:r.creator,query,url:r.url};
   }catch{ /* Try the next result if a host refuses downloads or the format is unsupported. */ }
 }
 throw Error('No usable photo');
}
