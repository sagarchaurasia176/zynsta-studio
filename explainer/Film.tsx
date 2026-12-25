import React from 'react';
import {AbsoluteFill,Audio,staticFile,useCurrentFrame} from 'remotion';
import '@fontsource/inter/latin-600.css';
import '@fontsource/inter/latin-400.css';
import {Plate,starts} from './Plate';
export function Film(){
 const time=useCurrentFrame()/30,n=starts.findLastIndex(v=>v<=time);
 return <AbsoluteFill><Audio src={staticFile('voice.wav')}/><Plate n={n} t={time-starts[n]} d={starts[n+1]-starts[n]}/></AbsoluteFill>
}
