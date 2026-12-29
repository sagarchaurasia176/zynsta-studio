import React from 'react';

const colors=['#76baff','#b99aff','#67e4bf'];
const ease=x=>1-(1-Math.max(0,Math.min(1,x)))**3;
const symbols=[
 [/cost|pay|bill|money|price|fee/i,'M3 6h18v13H3z M3 6l14-4v4 M21 11h-6v4h6'],
 [/server|ssd|stor|database/i,'M2 4h20v6H2z M2 14h20v6H2z M6 7h2 M6 17h2'],
 [/agent|model|ai\b/i,'M4 7h16v13H4z M12 7V3 M9 3h6 M9 12v2 M15 12v2 M9 17h6'],
 [/upload/i,'M3 15v6h18v-6 M12 16V3 M6 9l6-6 6 6'],
 [/edit|cut|trim/i,'M3 6h18 M3 12h18 M3 18h18 M7 3v6 M16 9v6 M10 15v6'],
 [/video|clip|footage|preview|play/i,'M2 4h20v16H2z M10 8l6 4-6 4z'],
 [/script|code|python/i,'M7 6l-6 6 6 6 M17 6l6 6-6 6 M14 3l-4 18'],
 [/file|rules|instruction|brief|plan/i,'M5 2h10l4 4v16H5z M9 9h6 M9 13h6 M9 17h4'],
 [/computer|system|dashboard|machine/i,'M2 4h20v13H2z M12 17v4 M7 21h10'],
 [/problem|review|check|find/i,'M17 10a7 7 0 1 1-14 0 7 7 0 1 1 14 0 M15 15l7 7'],
];
function Icon({label,index}){
 const path=symbols.find(([pattern])=>pattern.test(label))?.[1];
 return path?<svg width="74" height="74" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.65" strokeLinejoin="round" strokeLinecap="round"><path d={path}/></svg>:<b style={{fontSize:54}}>0{index+1}</b>;
}
export function Diagram({type,title,items,t,timing}){
 const stack=type==='list',compare=type==='compare';
 const gap=stack?20:78;
 const n=items.length;
 const width=stack?810:(950-gap*(n-1))/n;
 const opacity=Math.min(ease(t*4),ease((3.35-t)*4));
 return <div style={{position:'absolute',top:-80,width:'100%',height:810,opacity,
  background:'radial-gradient(ellipse,#1d335580,transparent 70%)'}}>
  <div style={{position:'absolute',inset:0,backgroundImage:'radial-gradient(#739ac844 2px,transparent 2px)',backgroundSize:'36px 36px',maskImage:'radial-gradient(ellipse,black,transparent 78%)'}}/>
  <div style={{position:'relative',textAlign:'center',fontSize:Math.min(66,1670/title.length),fontWeight:800,letterSpacing:-1.7,transform:'translateY('+22*(1-ease(t*4))+'px)'}}>{title}</div>
  <div style={{height:680,display:'flex',alignItems:'center',justifyContent:'center',flexDirection:stack?'column':'row',gap}}>
   {items.map((label,i)=>{
    const color=colors[i%3],start=timing?.[i]??(.18+i*(1.65/(n-1))),p=ease((t-start)*2.6);
    const line=ease((t-start+.47)*2.4);
    return <div key={i} style={{width,position:'relative'}}>
     {!!i&&!stack&&<div style={{position:'absolute',left:-gap,top:'50%',width:gap,textAlign:'center',transform:'translateY(-50%)',opacity:line,color,fontSize:35,fontWeight:700}}>
      {compare?'vs':<svg width={gap} height="40" style={{display:'block'}}><path d="M0 20H72 M56 6L72 20 56 34" fill="none" stroke={color} strokeWidth="5" strokeDasharray="120" strokeDashoffset={120*(1-line)}/><circle cx={66*((t+3-start)%1)} cy="20" r="6" fill="white"/></svg>}
     </div>}
     <div style={{height:stack?152:340,display:'flex',gap:stack?40:28,alignItems:'center',justifyContent:stack?'flex-start':'center',padding:stack?'0 44px':'0 14px',boxSizing:'border-box',flexDirection:stack?'row':'column',opacity:p,transform:'translate('+((stack?-65:0)*(1-p))+'px,'+48*(1-p)+'px) scale('+(.9+.1*p)+')',border:'3px solid '+color+'99',borderRadius:36,background:'linear-gradient(145deg,'+color+'28,#101c30)',boxShadow:'0 16px 50px #04091480'}}>
      <div style={{color,display:'flex'}}><Icon label={label} index={i}/></div>
      <strong style={{fontSize:stack?44:width>300?48:36,textAlign:'center',overflowWrap:'anywhere',maxWidth:'100%'}}>{label}</strong>
     </div>
    </div>
   })}
  </div>
 </div>;
}
