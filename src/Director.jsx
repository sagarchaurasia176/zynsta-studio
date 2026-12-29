import React from 'react';
import {AbsoluteFill,Audio,Html5Video,Img,OffthreadVideo,staticFile,useCurrentFrame,useVideoConfig} from 'remotion';
import {sceneAt,lessons} from './sequence.mjs';
import {Lesson} from './Lesson';
import {Motion} from './Motion';
import {Plate} from '../explainer/Plate';
import {TokenStory} from './TokenStory';
import {sections,storyStep} from './explain.mjs';
import {revealTimes} from './overlays.mjs';

const palettes={
 technical:['#0a1221','#1a3451','#83caff','#67e7c5'],
 story:['#171329','#372d56','#d3b6ff','#ffcf82'],
 cinema:['#120f10','#372725','#ffb58f','#ffdfb3']
};
function Graphic({s,url,opts,words}){
 const {cue,elapsed:t,d}=s;
 const n=sections.indexOf(cue.type),step=storyStep(cue.type);
 if(lessons.includes(cue.type))return <Lesson scene={s}/>;
 if(cue.type==='terminal'){
   const text=cue.items.join(' ')||cue.title;
   const typed=text.slice(0,Math.ceil(text.length*Math.min(1,t/Math.min(d*.6,3))));
   return <div style={{position:'absolute',inset:'136px 62px',display:'flex',flexDirection:'column',justifyContent:'center',gap:60}}>
     {cue.title&&text!==cue.title&&<div style={{textAlign:'center',font:'italic 82px Georgia',color:'#91cfff',overflowWrap:'anywhere'}}>{cue.title}</div>}
     <div style={{background:'#081222',border:'3px solid #38506f',borderRadius:38,padding:54,boxShadow:'0 22px 70px #0004'}}>
      <div style={{display:'flex',gap:16,marginBottom:55}}>{['#ff947f','#ffdc82','#64dfbd'].map(c=><div key={c} style={{width:22,height:22,borderRadius:30,background:c}}/>)}</div>
      <div style={{fontFamily:'Menlo,monospace',fontSize:text.length>75?38:text.length>40?48:62,lineHeight:1.4,overflowWrap:'anywhere',minHeight:260,color:'#d8eaff'}}><span style={{color:'#6be5bd'}}>› </span>{typed}<span style={{color:'#6be5bd',opacity:Math.floor(t*3)%2}}>▏</span></div>
     </div>
   </div>;
 }
 if(cue.type==='image')return <div style={{position:'absolute',inset:'70px 60px',transform:'scale('+(.92+.08*s.progress)+')'}}>
   {[-6,5].map(deg=><div key={deg} style={{position:'absolute',inset:20,borderRadius:30,border:'3px solid #91b7e458',background:'#17243b',transform:'rotate('+deg*(1-s.progress*.6)+'deg)'}}/>)}
   <Img src={url(cue.items[0]+'.webp')} style={{position:'relative',width:'100%',height:'100%',objectFit:'contain',borderRadius:30,background:'#101828',boxShadow:'0 18px 55px #0008'}}/>
 </div>;
 if(step>=0)return <TokenStory step={step} d={d} t={t}/>;
 if(n>=0)return <div style={{transform:'scale(.5625)',transformOrigin:'top left'}}><Plate n={n} d={d} t={t}/></div>;
 const timing=revealTimes(cue,words,d);
 return <div style={{position:'absolute',top:132,width:'100%'}}>
   <Motion cue={{...cue,at:0,timing}} time={t*3.35/d} color={opts.color} top={100}/>
 </div>;
}

// Keep the video mounted while changing compositions so narration never restarts.
export function DirectedScene({opts,media,words,faces=[],track,trim,from,offset,duration}){
 const {width:w,height:h,fps}=useVideoConfig();
 const elapsed=useCurrentFrame()*30/fps,time=(from+elapsed)/30;
 const s=sceneAt(track,offset+elapsed);
 const [base,halo,accent,complete]=palettes[opts.look];
 const wide=w>h,layout=s?.layout||'speaker',top=layout==='presenterTop';
 const cut=s?.mix??1;
 const full=layout==='canvas';
 const box=kind=>{
   if(kind==='speaker')return [0,0,w,h,0,1];
   if(kind==='canvas')return [w*.25,h*.68,w*.5,h*.32,50,0];
   if(wide)return [kind==='presenterTop'?58:w*.55,h*.15,w*.42,h*.63,44,1];
   return kind==='presenterTop'?[w*.09,h*.043,w*.82,h*.37,46,1]:[0,h*.536,w,h*.464,0,1];
 };
 const target=box(layout),other=box(s?.neighbour||layout);
 const [x,y,vw,vh,r,opacity]=target.map((v,i)=>other[i]+(v-other[i])*cut);
 const points=faces.filter(p=>Math.abs(p[0]-time)<1.3);
 const mean=k=>points.reduce((v,p)=>v+p[k],0)/(points.length||1);
 const ox=points.length?mean(1)*100:50,oy=points.length?mean(2)*100:42;
 const Video=media?Html5Video:OffthreadVideo;
 const url=name=>media?media+name:staticFile(name);
 const processed=opts.normalize||opts.denoise;
 const i=words.findIndex(({timestamp:[a,b]},j)=>a!=null&&time>=a&&time<Math.min(words[j+1]?.timestamp[0]??Infinity,(b??a+.35)+.16));
 const group=words[i]?.phrase;
 const phrase=i<0?'':(group==null?words.slice(i-i%4,i-i%4+4):words.filter(v=>v.phrase===group)).map(v=>v.text.trim()).join(' ');
 const artH=h*(full?.75:wide?.73:top?.38:.45);
 const size=Math.min((wide&&!full?w*.505:w*.976)/1080,artH/1040);
 const artX=(wide&&!full?w*(top?.728:.272):w/2)-540*size;
 const artY=(full?h*.457:wide?h*.476:top?h*.658:h*.293)-505*size;
 const railW=wide?w*.52:w*.8;
 const speaker=layout==='speaker';
 const font=opts.font==='Mono'?'Menlo,monospace':opts.font==='Editorial'?'Georgia':'Arial';
 return <AbsoluteFill style={{color:'white',fontFamily:'Arial',overflow:'hidden',background:'radial-gradient(ellipse at 50% 36%,'+halo+','+base+' 76%)'}}>
   {processed&&<Audio src={url('level.m4a')} trimBefore={trim}/>}
   <AbsoluteFill style={{backgroundImage:'linear-gradient(#b8d6ff0b 1px,transparent 1px),linear-gradient(90deg,#b8d6ff08 1px,transparent 1px)',backgroundSize:'58px 58px'}}/>
   <div style={{position:'absolute',left:x,top:y,width:vw,height:vh,opacity,borderRadius:r,overflow:'hidden',boxShadow:r?'0 28px 80px #0005':'none'}}>
    <Video muted={processed} src={url('video.mp4')} trimBefore={trim} style={{width:'100%',height:'100%',objectFit:'cover',objectPosition:ox+'% '+oy+'%',transform:'scale('+(opts.zoom?1+.016*(1-Math.cos(time*.82)):1)+')'}}/>
    <AbsoluteFill style={{background:speaker?'linear-gradient(transparent 54%,#020815aa)':!wide&&!top?'linear-gradient('+base+',transparent 10%)':'none'}}/>
   </div>
   {s&&<>
    {opts.progress&&<div style={{position:'absolute',top:h*(top&&!wide?.445:.038),width:railW,left:(wide&&!full?w*(top?.728:.272):w/2)-railW/2,display:'flex',gap:track.length>30?3:10,opacity:cut}}>
      {track.map((item,k)=><div key={k} style={{flex:1,height:7,background:'#ffffff24',borderRadius:8,overflow:'hidden'}}>
       <div style={{height:'100%',background:k<s.index?complete:accent,width:(k<s.index?100:k===s.index?100*s.progress:0)+'%'}}/>
      </div>)}
    </div>}
    <div style={{position:'absolute',left:artX,top:artY+(1-cut)*29,opacity:cut,width:1080,height:1040,transformOrigin:'top left',transform:'scale('+size+')'}}>
      <Graphic s={s} opts={opts} words={words} url={url}/>
    </div>
    {full&&<div style={{position:'absolute',width:'100%',top:h*.095,fontFamily:'Menlo,monospace',letterSpacing:5,fontSize:Math.round(h*.019),textAlign:'center',color:accent,opacity:cut}}>
       {String(s.index+1).padStart(2,'0')} &nbsp; / &nbsp; {String(track.length).padStart(2,'0')}
    </div>}
   </>}
   {opts.captions&&phrase&&<div style={{position:'absolute',left:'5%',right:'5%',textAlign:'center',top:layout==='split'&&!wide?'53.6%':'88%',transform:'translateY(-50%)'}}>
     <span style={{display:'inline-block',fontFamily:font,fontWeight:750,fontSize:wide?49:h<1500?43:53,lineHeight:1.2,letterSpacing:-1,background:'#070a10ed',borderRadius:16,padding:'12px 25px',maxWidth:'100%',overflowWrap:'anywhere',boxSizing:'border-box',boxShadow:'0 10px 32px #0003'}}>{phrase}</span>
   </div>}
   {opts.progress&&<div style={{position:'absolute',bottom:0,height:6,background:opts.color,width:(time/duration)*100+'%'}}/>}
 </AbsoluteFill>;
}
