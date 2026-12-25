// Keep project timestamps on the original 30 fps clock. Round cumulative
// boundaries so a sequence of cuts cannot accumulate timing drift.
export function timedClips(clips,fps){
 let offset=0;
 return clips.map(c=>{
  const start=Math.round(offset*fps/30);
  const output=offset;
  offset+=c.length;
  return {...c,output,length:Math.round(offset*fps/30)-start,trim:Math.round(c.from*fps/30)};
 }).filter(c=>c.length>0);
}
export function renderFps(opts){
 return opts.quickExport?15:30;
}

const sizes={'9:16':[1080,1920],'4:5':[1080,1350],'1:1':[1080,1080],'16:9':[1920,1080]};
export function canvasSize(aspect){
 const ratio=Object.hasOwn(sizes,aspect)?aspect:'9:16';
 const [width,height]=sizes[ratio];
 return {width,height,ratio};
}
