import {musicGain,speechPassages} from './music.mjs';
import {DirectedScene} from './Director';
import {sceneTrack,looks} from './sequence.mjs';
import {timedClips} from './render-timing.mjs';
import {Plate} from '../explainer/Plate';
import {TokenStory} from './TokenStory';
import {shot,storyStep} from './explain.mjs';
import React from 'react';
import {Img,Html5Video,Audio,AbsoluteFill,Composition,OffthreadVideo,Series,registerRoot,staticFile,useVideoConfig,useCurrentFrame} from 'remotion';

import {imageTrack,photoScene,revealTimes} from './overlays.mjs';
import {Motion} from './Motion';
import {framing} from './framing.mjs';
function Photo({src,elapsed,duration}){
  const t=elapsed/duration;
  const enter=1-Math.pow(1-Math.min(1,(elapsed+1/30)/Math.min(duration/3,.48)),3);
  return <div style={{position:'absolute',left:68,top:-88,width:944,height:868,
    transform:'translateY('+48*(1-enter)+'px) scale('+(.93+.07*enter)+')',
    opacity:enter,overflow:'hidden',borderRadius:46,background:'#151f30',boxShadow:'0 30px 75px #0008'}}>
    <Img src={src} style={{width:'100%',height:'100%',objectFit:'contain',transform:'scale('+(.92+.08*t)+')'}}/>
  </div>;
}
function Scene({words,peaks,duration,opts,from,trim,offset,photos,media,cues=[],faces=[]}){
  const elapsed=useCurrentFrame()*30/useVideoConfig().fps;
  const time=(elapsed+from)/30;
  const i=words.findIndex(({timestamp:[s,e]},n)=>s!=null && time>=s &&
    time<Math.min(words[n+1]?.timestamp[0]??Infinity,(e??s+.35)+.16));
  const group=words[i]?.phrase;
  const first=Math.floor(i/4)*4;
  const phrase=group==null?words.slice(first,first+4):words.filter(w=>w.phrase===group);
  const age=time-(words[i]?.timestamp[0]??0);
  const output=offset+elapsed;
  const scene=photoScene(photos,output)??(opts.graphics?shot(cues,time):null);
  const timing=React.useMemo(()=>scene&&revealTimes(scene.cue,words,scene.d),[scene?.cue,words,scene?.d]);
  const p=scene?.p||0;
  const step=scene?storyStep(scene.cue.type):-1;
  const inset=peaks?0:p;
  const radius=opts.shape==='box'?88:540;
  const {width,height}=useVideoConfig();
  const wide=width>height,vertical=height===1920;
  const diameter=wide?630:vertical?405:height===1350?324:260;
  const cx=wide?1480:width/2,cy=wide?465:vertical?1264:height*.69;
  const size=1-(1-diameter/1080)*inset;
  const dx=(cx-width/2)*inset,dy=(cy-height/2)*inset;
  const cutX=(width-1080)*inset/2,cutY=(height-1080)*inset/2;
  const scale=vertical?1:wide?.86:height*.55/1040;
  const artX=wide?90:(width-1080*scale)/2;
  const artY=vertical?(step>=0?0:200):step>=0?0:scene?.cue.type==='image'?height*.08:height*.04;
  const zoom=opts.zoom?1+.035*p:1;
  const frame=framing(faces,time,zoom,width/height);
  const face=faces.filter(a=>Math.abs(a[0]-time)<1);
  const mean=k=>face.reduce((v,a)=>v+a[k],0)/(face.length||1);
  const ox=face.length?100*mean(1):50,oy=face.length?100*mean(2):50;
  const Video=media?Html5Video:OffthreadVideo;
  const url=name=>media?media+name:staticFile(name);
  const style=opts.font||'Bold';
  const family=style==='Editorial'?'Georgia':style==='Mono'?'Menlo,monospace':'Arial Black,Arial';
  const processed=opts.normalize||opts.denoise;
  return <AbsoluteFill style={{background:peaks?'radial-gradient(circle at top right,#23448b,#0a1126 65%)':'#0B101A',color:'white',fontFamily:'Arial'}}>
    {(processed||peaks) && <Audio trimBefore={trim} src={url(processed?'level.m4a':'audio.m4a')}/>}
    {scene && <div style={{position:'absolute',left:artX,top:artY,transformOrigin:"top left",transform:"scale("+scale+")",width:1080,height:1040,opacity:p}}>
      {scene.cue.type==='image'?<Photo src={url(scene.cue.items[0]+'.webp')} elapsed={scene.elapsed} duration={scene.d}/>:step>=0?<TokenStory step={step} d={scene.d} t={scene.elapsed}/>:scene.n>=0?<div style={{transform:'scale(.5625)',transformOrigin:'top left'}}><Plate n={scene.n} d={scene.d} t={scene.elapsed}/></div>:
      <Motion cue={{...scene.cue,at:0,timing}} time={scene.elapsed*3.35/scene.d} color={opts.color} top={130}/>}
    </div>}
    <AbsoluteFill style={{overflow:'hidden',clipPath:'inset('+cutY+'px '+cutX+'px round '+radius*inset+'px)',transform:'translate('+dx+'px,'+dy+'px) scale('+size+')'}}>
    {peaks?<div style={{position:'absolute',top:!scene?'31%':wide?'29%':'60%',left:scene&&wide?'58%':'9%',right:'9%',display:'flex',gap:6,height:290,transform:scene&&!wide&&!vertical?'scaleY(.58)':'none',transformOrigin:'top',alignItems:'center'}}>
      {peaks.map((v,n)=><div key={n} style={{flex:1,borderRadius:10,height:12+260*Math.sqrt(v/Math.max(1,...peaks)),background:n/peaks.length<=time/duration?opts.color:'#6997ff'}}/>)}
    </div>:<Video muted={processed} trimBefore={trim} src={url('video.mp4')} style={{width:'100%',height:'100%',objectFit:inset>0?'cover':'contain',objectPosition:inset>0?ox+'% '+oy+'%':'center',transform:inset>0&&!vertical?'none':inset>0?'translateY('+Math.max(-9,Math.min(9,(50-oy)*.78))*inset+'%) scale('+(1-.22*inset)+')':frame.transform}}/>}
    </AbsoluteFill>
    {!peaks && inset>0 && <div style={{position:'absolute',left:cx-diameter/2-2,top:cy-diameter/2-2,width:diameter+4,height:diameter+4,boxSizing:'border-box',border:'5px solid #76BDFF',borderRadius:radius*diameter/1080,opacity:inset**8}}/>}
    {opts.progress && <div style={{position:'absolute',bottom:0,height:10,width:100*time/duration+'%',background:opts.color}}/>}
    {opts.captions && i>=0 && <div style={{position:'absolute',bottom:vertical?(peaks&&!scene?'28%':'10%'):'3%',left:'7%',right:'7%',textAlign:'center',fontFamily:family,fontSize:vertical||wide?(style==='Mono'?51:57):44,lineHeight:1.24,fontWeight:600,textShadow:'0 2px 5px #0009',background:'#080e20bf',borderRadius:18,padding:'14px 20px',borderBottom:'4px solid '+opts.color,overflowWrap:'anywhere'}}>
      {phrase.map(w=>w.text.trim()).join(' ')}
    </div>}
  </AbsoluteFill>;
}
export function Edit(props){
  const cues=props.cues||[];
  const directed=looks.includes(props.opts.look)&&!props.peaks;
  const track=React.useMemo(()=>directed?sceneTrack(cues,props.clips,props.opts):[],[directed,cues,props.clips,props.opts]);
  const photos=imageTrack(cues,props.clips);
  const diagrams=cues.filter(c=>c.type!=='image');
  const {fps,durationInFrames}=useVideoConfig();
  const music=props.opts.music;
  const passages=React.useMemo(()=>music?.duck?speechPassages(props.words,props.clips):[],[music,props.words,props.clips]);
  const gain=React.useCallback(frame=>musicGain(music,frame,fps,durationInFrames,passages),[music,fps,durationInFrames,passages]);
  return <>
    {music?.volume>0&&<Audio key={music.file} src={props.media?props.media+music.file:staticFile(music.file)} volume={gain}/>}
    <Series>{timedClips(props.clips,fps).map(c=>(
    <Series.Sequence key={c.from} durationInFrames={c.length}>
      {directed?<DirectedScene {...props} track={track} offset={c.output} from={c.from} trim={c.trim}/>:
       <Scene {...props} cues={diagrams} photos={photos} offset={c.output} from={c.from} trim={c.trim}/>}
    </Series.Sequence>
  ))}</Series></>;
}
