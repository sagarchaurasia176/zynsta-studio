import React from 'react';

const ease=x=>1-(1-Math.max(0,Math.min(1,x)))**3;
const blue='#79bcff',mint='#6fe6c2',violet='#be9bff',ink='#101c30';
const stroke={strokeLinecap:'round',strokeLinejoin:'round',fill:'none'};

function Transfer({t,up,color}){
 const travel=Math.min(1,Math.max(0,(t-.5)/2));
 return <>
   <path d="M391 244a75 75 0 1 1 17-148 139 139 0 0 1 255 8 71 71 0 0 1 20 140Z"
     transform="translate(0 35)" fill="#213a59" stroke={blue} strokeWidth="7"/>
   <g stroke={violet} strokeWidth="7" fill="#1e2949">
     <rect x="276" y="547" width="528" height="100" rx="32"/>
     <path d="M324 597h175" {...stroke}/>
     <circle cx="744" cy="597" r="10" fill={mint} stroke="none"/>
   </g>
   <path d="M540 278V547" stroke="#709acb" strokeWidth="5" strokeDasharray="10 12"/>
   {[0,1,2].map(i=>{
     const f=Math.max(0,Math.min(1,(travel-.19*i)/.62));
     return <g key={i} transform={'translate(540 '+(up?548-f*270:278+f*270)+')'} opacity={Math.sin(f*Math.PI)**.4}>
       <rect x="-48" y="-32" width="96" height="64" rx="16" fill={color}/>
       <path d={up?'M-15 6L0 -8 15 6':'M-15 -6L0 8 15 -6'} stroke={ink} strokeWidth="7" {...stroke}/>
     </g>;
   })}
   <path d="M327 596h170" stroke={mint} strokeWidth="10" pathLength="1" strokeDasharray="1" strokeDashoffset={1-travel} {...stroke}/>
 </>;
}
function Search({t,color}){
 const reveal=ease((t-1.35)*1.6);
 const x=390+248*ease((t-.6)*.78),y=226+265*ease((t-.5)*.68);
 return <>
   {[0,1,2].map(i=><g key={i} transform={'translate(195 '+(110+i*180)+')'} opacity={ease(t*3-i*.4)}>
     <rect width="690" height="144" rx="25" fill={ink} stroke={i===2&&reveal?mint:'#3e5374'} strokeWidth="5"/>
     <rect x="28" y="28" width="88" height="88" rx="21" fill={[blue,violet,mint][i]}/>
     <path d={'M157 51h'+(375-i*50)+' M157 92h'+(222+i*80)} stroke="#7391b8" strokeWidth="17" {...stroke}/>
   </g>)}
   <g transform={'translate('+x+' '+y+')'} stroke={color} strokeWidth="17">
     <circle r="112" fill="#12213ccf"/>
     <path d="M82 82l100 100" {...stroke}/>
     <path d="M-48 0l32 32 63-70" stroke={mint} pathLength="1" strokeDasharray="1" strokeDashoffset={1-reveal} {...stroke}/>
   </g>
 </>;
}
function Editing({t,color}){
 const join=ease((t-1.35)*1.35);
 const head=175+710*Math.min(1,t/3);
 return <>
   <rect x="95" y="130" width="890" height="448" rx="42" stroke="#365677" strokeWidth="4" fill={ink}/>
   {Array.from({length:33},(_,i)=><path key={i} d={'M'+(140+i*25)+' 180v'+(i%4?14:32)} stroke="#778ea8" strokeWidth="4"/>)}
   {[0,1].map(i=><g key={i} transform={'translate('+(i?635-180*join:140)+' 250)'}>
     <rect width="305" height="113" rx="17" fill={i?violet:blue}/>
     <path d="M133 29l46 28-46 28Z" fill={ink}/>
     {Array.from({length:30},(_,j)=>{
       const h=10+36*Math.abs(Math.sin(j*.72+i)*Math.cos(j*.28));
       return <path key={j} d={'M'+(8+j*10)+' '+(460-250-h)+'v'+h*2} stroke={mint} strokeWidth="6" {...stroke}/>;
     })}
   </g>)}
   <rect x="455" y="250" width="170" height="265" rx="16" fill="#fc89752c" stroke="#fc8975" strokeDasharray="10 10" strokeWidth="4" opacity={ease(t*2)*(1-join)}/>
   <path d={'M'+head+' 193v349m-15-349h30l-15 23Z'} stroke={color} fill={color} strokeWidth="6"/>
 </>;
}

export function ActionScene({type,title,t,color}){
 const percent=Number.parseInt(title,10);
 return <svg viewBox="0 0 1080 800" width="1080" height="800" style={{position:'absolute',top:-50,opacity:ease(t*3)*ease((3.35-t)*4)}}>
   <defs>
     <pattern id="dots" width="34" height="34" patternUnits="userSpaceOnUse"><circle cx="17" cy="17" r="2" fill="#6282a94d"/></pattern>
     <radialGradient id="halo"><stop stopColor="#24436a"/><stop offset="1" stopColor="#0b101a"/></radialGradient>
   </defs>
   <rect width="1080" height="800" fill="url(#halo)"/>
   <rect x="40" y="25" width="1000" height="740" fill="url(#dots)"/>
   <g transform={'translate(0 '+(46*(1-ease(t*2.6)))+')'}>
     {type==='metric'?<>
       <circle cx="540" cy="340" r="244" fill={ink} stroke="#263e60" strokeWidth="40"/>
       {percent>0&&<circle cx="540" cy="340" r="244" fill="none" stroke={color} strokeWidth="40"
         transform="rotate(-90 540 340)" pathLength="100" strokeDasharray="100" strokeDashoffset={100-percent*ease((t-.12)*.66)}/>}
       <text x="540" y="385" fill="white" fontSize="132" fontWeight="800" textAnchor="middle">{title}</text>
     </>:<>
       {type==='editing'?<Editing t={t} color={color}/>:type==='search'?<Search t={t} color={color}/>:<Transfer up={type==='upload'} t={t} color={color}/>}
       <text x="540" y="744" fill="white" fontSize={Math.min(62,1420/title.length)} fontWeight="700" textAnchor="middle">{title}</text>
     </>}
   </g>
 </svg>;
}
