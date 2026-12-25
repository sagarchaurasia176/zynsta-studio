import React from 'react';
import {spring} from 'remotion';
export const blue='#65B6FF',purple='#B69AFF',green='#53E3B5',ink='#0B101A',white='#F2F6FF',gray='#98ABC5';
const colors=[blue,purple,green,blue,purple,green],tokens=['Why','is','the','sky','blue','?'];
export const ramp=(t:number,d=1)=>Math.max(0,Math.min(1,t/d));
const ease=(t:number,d=1)=>{const x=ramp(t,d);return x*x*(3-2*x)};
const pop=(t:number)=>spring({frame:Math.max(0,t*30),fps:30,config:{damping:18,stiffness:130}});
const mix=(a:number,b:number,p:number)=>a+(b-a)*p;
export function Text({x,y,s=38,c=white,a='middle',w=600,children}:{x:number,y:number,s?:number,c?:string,a?:'start'|'middle'|'end',w?:number,children:React.ReactNode}){
 return <text x={x} y={y} textAnchor={a} dominantBaseline="central" fontSize={s} fontWeight={w} fill={c}>{children}</text>
}
function Box({x,y,w,h,c=blue,r=22,fill='#111D30'}:{x:number,y:number,w:number,h:number,c?:string,r?:number,fill?:string}){
 return <rect x={x-w/2} y={y-h/2} width={w} height={h} rx={r} fill={fill} stroke={c} strokeOpacity=".65" strokeWidth={2}/>
}
function Dot({x,y,c,r=8}:{x:number,y:number,c:string,r?:number}){
 return <g><circle cx={x} cy={y} r={r*2.4} fill={c} opacity=".12"/><circle cx={x} cy={y} r={r} fill={c}/></g>
}
function Flow({x,y,end,t,c=blue}:{x:number,y:number,end:number,t:number,c?:string}){
 const p=ramp(t,.42),dx=end-x;
 return <g opacity={p}><path d={`M${x} ${y} h${dx*p}`} stroke={c} strokeWidth={3} opacity=".6"/><path d={`M${end-13} ${y-8} l13 8 -13 8`} fill="none" stroke={c} strokeWidth={3}/>{p===1&&<Dot x={x+dx*((t*1.3)%1)} y={y} c={c} r={6}/>}</g>
}
export function Token({i,x,y,p=1,active=true}:{i:number,x:number,y:number,p?:number,active?:boolean}){
 const c=colors[i];
 return <g transform={`translate(${x},${y}) scale(${p})`} opacity={active?1:.42}><Box x={0} y={0} w={192} h={106} c={c} fill={['#102C46','#281F44','#10332E'][i%3]}/><Text x={0} y={0} s={44} c={c}>{tokens[i]}</Text></g>
}
const tx=(i:number)=>335+i*250;
const q='Why is the sky blue?';
export function Chat({t,answer=false}:{t:number,answer?:boolean}){
 const typed=answer?q:q.slice(0,Math.floor(ramp(t-.6,2.5)*q.length));
 const reply=['The',' sky',' looks',' blue',' because',' air',' scatters',' blue',' light',' more',' than',' red',' light','.'];
 const count=Math.min(reply.length,1+Math.floor(ramp(t-.25,5.25)*reply.length));
 const body=reply.slice(0,count).join('');
 const zoom=answer?1:1+.16*ease(t-4.4,2.6);
 return <g transform={`translate(960 555) scale(${zoom}) translate(-960 -555)`}>
 <Box x={960} y={520} w={1330} h={490} c="#425573" fill="#101928" r={36}/>
 <Dot x={370} y={339} c={green}/><Text x={404} y={339} c={gray} a="start" s={26}>Chat session</Text>
 <Box x={1185} y={430} w={760} h={105} c={blue} fill="#143358" r={36}/>
 <Text x={850} y={430} a="start" s={43}>{typed}{!answer&&t<3.2?'▏':''}</Text>
 <Text x={370} y={540} a="start" s={24} c={green}>MODEL</Text>
 {answer?<><Text x={370} y={609} a="start" s={38}>{body.slice(0,44)}</Text><Text x={370} y={668} a="start" s={38}>{body.slice(44)}</Text></>:<g opacity={ramp(t-3.2,.35)}>
 {['Tokens','Layers','Prediction'].map((v,i)=><g key={v} opacity={ramp(t-3.25-i*.5,.4)}><Box x={535+i*430} y={642} w={318} h={100} c={colors[i]}/><Text x={535+i*430} y={642} c={colors[i]}>{v}</Text>
 {i<2&&<Flow x={700+i*430} end={797+i*430} y={642} t={t-3.5-i*.5}/>}</g>)}</g>}
 {answer&&<g opacity={ramp(t-.4,.35)}>{['Predict','Append','Repeat'].map((v,i)=><g key={v}><Text x={640+i*320} y={861} c={colors[i]} s={34}>{v}</Text>{i<2&&<Flow x={735+i*320} y={861} end={855+i*320} t={t} c={green}/>}</g>)}
 <path d="M1380 864 Q1460 930 1320 930 H600 Q475 930 536 872" stroke={green} strokeWidth={3} fill="none" opacity=".6"/><Dot x={1320-720*((t*1.25)%1)} y={930} c={green}/></g>}
 </g>
}
export function Split({t}:{t:number}){
 const p=ease(t-3.5,1.45);
 return <g><g opacity={1-p}><Box x={960} y={526} w={830} h={144}/><Text x={960} y={526} s={58}>{q}</Text></g>
 {tokens.map((v,i)=>{const u=ease(t-3.45-i*.09,1.1);return <g key={v} opacity={u}><Token i={i} x={mix(960+(i-2.5)*98,tx(i),u)} y={526-50*Math.sin(u*Math.PI)} p={.7+.3*u}/><g opacity={ramp(t-5.5-i*.08,.32)}><Text x={tx(i)} y={655} s={25} c={gray}>TOKEN 0{i+1}</Text></g></g>})}
 <g opacity={ramp(t-1,.4)*(1-p)}><Text x={960} y={382} c={blue} s={27}>INPUT PROMPT</Text></g></g>
}
export function Vectors({t}:{t:number}){
 const p=ease(t-.55,.86), move=ease(t-4.6,1.35);
 return <g>{tokens.map((v,i)=><g key={v}><Token i={i} x={tx(i)} y={526-195*p}/>
 <g opacity={ramp(t-1.35-i*.1,.4)*(1-move)}><path d={`M${tx(i)} 395 v75 l-9 -10 m9 10 l9 -10`} fill="none" stroke={colors[i]} strokeWidth={3}/>
 <Box x={tx(i)} y={626} w={170} h={248} c={colors[i]}/>
 {[0,1,2,3].map(k=><Text key={k} x={tx(i)} y={546+k*53} c={colors[i]} s={31}>{Math.sin(12*i+5*k+.65).toFixed(2)}</Text>)}</g></g>)}
 <g opacity={move}>{[0,1,2,3,4].map(j=><path key={j} d={`M${390+210*j} 831 l270 -350 M${390+67.5*j} ${831-87.5*j} h840`} stroke="#34445B" strokeWidth={2}/>)}
 {tokens.map((v,i)=>{const x=mix(tx(i),[620,720,1040,1220,1080,832][i],move),y=mix(625,[720,550,763,565,620,705][i],move);
 return <g key={v}><Dot x={x} y={y} c={colors[i]} r={13}/><Text x={x+26} y={y-25} s={28} a="start" c={colors[i]}>{v}</Text></g>})}
 <path d="M1080 620 L1220 565" stroke={green} strokeWidth={4} strokeDasharray="9 8" opacity={ramp(t-7,.6)}/></g>
 <Text x={960} y={907} c={gray} s={25}>Illustrative values · simplified projection</Text></g>
}
export function Layers({t}:{t:number}){
 return <g>{tokens.map((v,i)=><g key={v} transform={`translate(215 ${337+i*85}) scale(.64)`}><Token i={i} x={0} y={0}/></g>)}
 {[0,1,2].map(i=>{const x=564+i*422,d=t-.8-i*.62,p=pop(d);return <g key={i} opacity={ramp(d,.36)}>
 <Flow x={x-(i?278:280)} y={550} end={x-160} t={d}/><g transform={`translate(${x} 550) scale(${p})`}>
 <Box x={0} y={0} w={306} h={540} c={colors[i]} r={32}/><Text x={0} y={-210} c={colors[i]} s={27}>LAYER 0{i+1}</Text>
 <Box x={0} y={-80} w={252} h={100} c={purple} fill="#281F44"/><Text x={0} y={-80} s={30}>Attention</Text>
 <path d="M0 -30 V40 l-9 -9 m9 9 l9 -9" stroke={gray} strokeWidth={3} fill="none"/><Dot x={0} y={-24+60*((t+i*.3)%1)} c={green} r={6}/>
 <Box x={0} y={100} w={252} h={100} c={blue}/><Text x={0} y={100} s={26}>Feed-forward</Text>
 {tokens.map((v,j)=><Dot key={v} x={-100+j*40} y={206} r={6+3*Math.cos(j+t*4)} c={colors[j]}/>)}</g></g>})}
 <Flow x={1568} end={1730} y={550} t={t-3.1} c={green}/><g opacity={ramp(t-3.5,.5)}><Text x={1760} y={550} s={48} c={green}>…</Text></g>
 <Text x={960} y={906} s={26} c={gray}>Simplified transformer stack</Text></g>
}
export function Attention({t}:{t:number}){
 return <g>{tokens.slice(0,5).map((v,i)=>{
 const d=t-.6-(4-i)*.37,p=ease(d,.85),strong=i===3||i===0;
 return <path key={v} pathLength={1} strokeDasharray={1} strokeDashoffset={1-p} d={`M1585 610 C1585 ${170+i*67} ${tx(i)} ${170+i*67} ${tx(i)} 610`} stroke={strong?colors[i]:'#5777a0'} strokeWidth={strong?5+6*ease(t-4.6,.8):3} opacity={strong?1:.52} fill="none"/>})}
 {tokens.map((v,i)=><Token key={v} i={i} x={tx(i)} y={667} active={i===5||i===0||i===3||t<4.6}/>)}
 <Text x={1585} y={800} s={25} c={green}>QUERY</Text><Text x={960} y={904} s={26} c={gray}>Thicker lines show stronger attention in one illustrative head</Text></g>
}
export function Prediction({t}:{t:number}){
 return <g><Text x={960} y={291} c={white} s={44}>{q}</Text>
 {['The','Blue','Sunlight','Other'].map((v,i)=>{const y=429+i*110,p=ease(t-1.28-.14*i,1.1),pct=[56,24,14,6][i],chosen=i===0&&t>4.2;
 return <g key={v} opacity={ramp(t-.25-i*.12,.35)}><Text x={460} y={y} a="end" c={chosen?green:white}>{v}</Text>
 <rect x={510} y={y-26} width={850} height={52} rx={16} fill="#1B283D"/><rect x={510} y={y-26} width={850*pct*p/100} height={52} rx={16} fill={chosen?green:colors[i%2]}/>
 <Text x={1485} y={y} c={chosen?green:white}>{Math.round(pct*p)}%</Text>{chosen&&<Text x={1640} y={y} c={green} s={27}>SELECTED</Text>}</g>})}
 <Text x={960} y={908} c={gray} s={26}>Example distribution · one possible choice</Text></g>
}
