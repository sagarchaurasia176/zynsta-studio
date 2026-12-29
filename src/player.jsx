import {sceneTrack,lessons} from './sequence.mjs';
import {captionWords,speechCard,completeCues} from './speech.mjs';
import {canvasSize} from './render-timing.mjs';
import React from 'react';
import {createRoot} from 'react-dom/client';
import {Player} from '@remotion/player';
import {Edit} from './Edit';
const root=createRoot(document.getElementById('live'));
let ref=null,frames=0,player=null,rate=1;
const attach=node=>{
  ref=node;
  if(node)for(const event of ['play','pause','ended'])node.addEventListener(event,()=>window.playing?.(event==='play'));
  if(node)node.addEventListener('frameupdate',e=>window.liveTime?.(e.detail.frame,frames));
};
import {imageTrack,matchPhrase,outputFrame} from './overlays.mjs';
window.draft={
  sceneTrack,lessons,canvasSize,imageTrack,matchPhrase,outputFrame,captionWords,speechCard,completeCues,
  show(props,start){
    frames=props.clips.reduce((s,c)=>s+c.length,0);
    const {width,height}=canvasSize(props.opts.aspect);
    player=<Player playbackRate={rate} preservePitch ref={attach} component={Edit} compositionWidth={width} compositionHeight={height}
      durationInFrames={frames} fps={30} inputProps={props} controls={false} clickToPlay doubleClickToFullscreen spaceKeyToPlayOrPause={false}
      initialFrame={Math.min(frames-1,start)} style={{width:'100%',height:'100%'}}/>;
    root.render(player);
  },
  speed(value){
    rate=value;
    if(player){
      player=React.cloneElement(player,{playbackRate:rate});
      root.render(player);
    }
  },
  hide(){player=null;root.render(null)},
  fullscreen(){ref?.requestFullscreen()},
  mute(value){if(value)ref?.mute();else ref?.unmute()},
  toggle(){ref?.toggle()},
  pause(){ref?.pause()},
  seek(frame,play){ref?.seekTo(Math.min(frames-1,Math.max(0,Math.round(frame))));if(play)ref?.play()},
  get frame(){return ref?.getCurrentFrame()??0}
};
