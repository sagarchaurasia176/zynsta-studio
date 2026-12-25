import React from 'react';
import {AbsoluteFill,Audio,staticFile,useCurrentFrame} from 'remotion';


import {Chat,Split,Vectors,Layers,Attention,Prediction,Text,blue,green,purple,gray,ramp} from './Diagrams';
export const starts=[0,7.2,14.52,23.7,30.58,38.66,46.06,53];
export const headings=['How large language models work','Tokenization','Embeddings','Transformer layers','Self-attention','Next-token prediction','Generating the answer'];
export function Plate({n,t,d}:{n:number,t:number,d:number}){
 const color=[blue,purple,green][n%3],p=t/d;
 const Scene=[Chat,Split,Vectors,Layers,Attention,Prediction,Chat][n];
 const opacity=Math.min(n?ramp(t,.22):1,ramp(d-t,.26));
 return <svg width="1920" height="1080" viewBox="0 0 1920 1080" style={{fontFamily:'Inter,Arial',background:'#0B101A'}}>
 <defs><pattern id="grid" width="64" height="64" patternUnits="userSpaceOnUse"><path d="M64 0H0V64" stroke="#23314a" strokeWidth={1.4} opacity=".46" fill="none"/></pattern>
 <radialGradient id="glow"><stop stopColor={color} stopOpacity=".10"/><stop offset="1" stopColor={color} stopOpacity="0"/></radialGradient></defs>
 <rect width="1920" height="1080" fill="url(#grid)"/><ellipse cx={770+330*p} cy={560} rx="1040" ry="670" fill="url(#glow)"/>
 <Text x={102} y={87} a="start" c={color} s={25}>LANGUAGE MODELS   /   0{n+1}</Text>
 <Text x={1815} y={87} a="end" s={25} c={gray}>0{n+1}   /   07</Text>
 <g opacity={opacity}>
 <Text x={100} y={177} a="start" s={71}>{headings[n]}</Text>
 <g transform={`translate(960 540) scale(${.992+.016*p}) translate(-960 -540)`}><Scene t={t*(starts[n+1]-starts[n])/d} answer={n===6}/></g>
 </g>
 {headings.map((h,i)=><g key={h}><rect x={100+i*248} y={1006} width={232} height={6} rx={3} fill="#263248"/><rect x={100+i*248} y={1006} width={232*(i<n?1:i===n?p:0)} height={6} rx={3} fill={i===n?color:'#527497'}/></g>)}
 </svg>
}
