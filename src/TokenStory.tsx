import React from 'react';
import {spring} from 'remotion';
const B='#73baff',G='#60edc3',P='#bda3ff',W='#f1f6ff',S='#9eb3d0';
const palette=[B,P,G], words=['The','sky','is'];
const titles=['How LLMs work','Your prompt','Breaking it down','Meet the tokens','Inside the model','Reading context','What comes next?','One token at a time','The prediction loop'];
const clamp=(v:number)=>Math.min(1,Math.max(0,v));
const ease=(v:number)=>1-(1-clamp(v))**3;
const pop=(v:number)=>spring({fps:30,frame:Math.max(0,v*30),config:{damping:19,stiffness:140}});
type Props={step:number,t:number,d:number};
function Label({x,y,s=48,c=W,children}:{x:number,y:number,s?:number,c?:string,children:React.ReactNode}){
 return <text x={x} y={y} fill={c} fontSize={s} fontWeight={600} textAnchor="middle" dominantBaseline="central">{children}</text>
}
function Tile({x,y,w,h=116,c=B,text,s=49}:{x:number,y:number,w:number,h?:number,c?:string,text:string,s?:number}){
 return <g><rect x={x-w/2} y={y-h/2} width={w} height={h} rx={25} fill={c} fillOpacity=".105" stroke={c} strokeWidth={2}/><Label x={x} y={y} s={s} c={c}>{text}</Label></g>
}
function Packet({x,y,c=G}:{x:number,y:number,c?:string}){
 return <g><circle cx={x} cy={y} r={24} fill={c} opacity=".14"/><circle cx={x} cy={y} r={10} fill={c}/></g>
}
function Stack({t}:{t:number}){
 return <>{['Input vectors','Self-attention','Feed-forward'].map((a,i)=>{
 const y=530+166*i,k=pop(t-.34*i);
 return <g key={i} opacity={k}><g transform={`translate(540 ${y}) scale(${k})`}>
 <rect x={-350} y={-53} width={700} height={106} rx={22} stroke={palette[i]} strokeWidth={2} fill="#15243c"/>
 <Label x={-100} y={0} s={41}>{a}</Label>
 {Array.from({length:12},(_,j)=><rect key={j} x={120+16*j} y={-26} width={10} height={52} rx={5} fill={palette[i]} opacity={.54+.4*Math.sin(j*1.2+t*5)}/>)}
 </g>{i<2&&<><path d={`M540 ${y+54} v54 l-9 -9 m9 9 l9 -9`} stroke={B} fill="none" strokeWidth={4}/><Packet x={540} y={y+54+54*((t*1.35)%1)}/></>}</g>})}</>
}
export function TokenStory({step,t,d}:Props){
 const f=t/d, split=step===2?ease((f-.08)*1.45):step>2?1:0;
 const chosen=step>=7||step===6&&f>.69;
 const sentence=['The','sky','is','blue','today','.'];
 const count=step===8?6:4+Math.min(2,Math.floor(f*3));
 return <svg width={1080} height={1040} viewBox="0 0 1080 1040" style={{fontFamily:'Inter,Arial'}}>
 <defs><pattern id="dots" width={36} height={36} patternUnits="userSpaceOnUse"><circle cx={1} cy={1} r={1.5} fill="#608bc8" opacity=".22"/></pattern>
 <radialGradient id="halo"><stop stopColor="#174682" stopOpacity=".52"/><stop offset="1" stopColor="#0b101a" stopOpacity="0"/></radialGradient></defs>
 <ellipse cx={540} cy={600} rx={600} ry={560} fill="url(#halo)"/><rect width={1080} height={1040} fill="url(#dots)"/>
 <g transform={`translate(0 ${22*(1-pop(t))})`}>
 {titles.map((_,i)=><rect key={i} x={92+i*101} y={85} width={87} height={7} rx={3} fill={i<step?B:i===step?G:'#293750'}/>)}
 <Label x={540} y={212} s={step===7?77:83}>{titles[step]}</Label></g>
 {step===0&&<g>
 {['Prompt','LLM','Next token'].map((v,i)=><g key={i} opacity={ease(t*2-i*.68)}>
 <Tile x={540} y={417+i*228} w={510} c={palette[i]} text={v}/>
 {i<2&&<><path d={`M540 ${477+i*228} v102 l-12 -12 m12 12 l12 -12`} stroke={B} strokeWidth={4} fill="none"/><Packet x={540} y={477+i*228+100*((t*1.3)%1)}/></>}</g>)}</g>}
 {step===1&&<g>
 <rect x={88} y={365} width={904} height={418} rx={45} stroke="#436589" strokeWidth={3} fill="#101c2f"/>
 <Label x={260} y={447} s={30} c={S}>TEXT INPUT</Label>
 <Label x={540} y={585} s={90}>{'The sky is'.slice(0,Math.floor(clamp((t-.45)/1.75)*10))}▏</Label>
 <circle cx={900} cy={697} r={50} fill={B}/><path d="M900 721v-49m-21 21l21 -21 21 21" fill="none" stroke="#0b101a" strokeWidth={7}/>
 <g opacity={ease(t-2.15)}><Label x={540} y={890} s={39} c={S}>Which token comes next?</Label></g></g>}
 {step>=2&&step<=6&&words.map((word,i)=>{
 const y=step<=3?555:360,x=540+(i-1)*(145+148*split);
 return <g key={i}><g opacity={split}><Tile x={x} y={y} w={246} c={palette[i]} text=""/></g>
 <Label x={x} y={y} s={64} c={split>.5?palette[i]:W}>{word}</Label>
 {step===3&&<g opacity={ease(t*2-i*.42)}><path d={`M${x} 633v75`} stroke={palette[i]} strokeWidth={3}/><Tile x={x} y={784} w={225} h={90} c={palette[i]} s={36} text={'Token '+(i+1)}/></g>}
 </g>})}
 {step===2&&<g opacity={split}><Label x={540} y={789} s={42} c={S}>1 prompt   →   3 pieces</Label></g>}
 {step===4&&<Stack t={t}/>}
 {step===5&&<g>
 {[247,540,833].map((x,i)=><g key={i}><path d={`M${x} 425 Q${x} 625 540 740`} fill="none" stroke={palette[i]} strokeWidth={i===1?10:4} pathLength={1} strokeDasharray={1} strokeDashoffset={1-ease(t*1.2-i*.18)}/>
 <Packet x={x+(540-x)*((t*.85+i*.25)%1)**2} y={425+315*((t*.85+i*.25)%1)} c={palette[i]}/></g>)}
 <Tile x={540} y={786} w={680} text="Context vector" c={G}/>
 <Label x={540} y={946} s={32} c={S}>Illustrative attention weights</Label></g>}
 {step===6&&<g>{['blue','clear','dark','other'].map((word,i)=>{
 const y=535+105*i,pct=[58,22,14,6][i],k=ease((f-.05*i)*2.4),c=i===0&&chosen?G:i===1?P:B;
 return <g key={word}><Label x={192} y={y} s={44} c={c}>{word}</Label>
 <rect x={320} y={y-24} width={500} height={48} rx={12} fill="#243146"/><rect x={320} y={y-24} width={pct*5*k} height={48} rx={12} fill={c}/>
 <Label x={920} y={y} s={42} c={c}>{Math.round(pct*k)}%</Label></g>})}
 <Label x={540} y={957} s={33} c={chosen?G:S}>{chosen?'Selected  →  blue':'Example probabilities'}</Label></g>}
 {step>=7&&<g><Tile x={540} y={439} w={912} h={169} text={sentence.slice(0,count).join(' ').replace(' .','.')} s={59} c={G}/>
 {['Predict','Append','Repeat'].map((v,i)=><Tile key={v} x={230+310*i} y={712} w={260} h={105} s={42} text={v} c={palette[i]}/>)}
 <path d="M360 712h50m260 0h50M850 772v36q0 68 -72 68H302q-72 0 -72 -68v-34l-10 12m10 -12l10 12" fill="none" stroke={B} strokeWidth={4}/>
 <Packet x={778-476*((t*.7)%1)} y={876}/><Label x={540} y={977} s={33} c={S}>Each new token joins the context</Label></g>}
 </svg>
}
