import React from 'react';
const colors=['#85c6ff','#c2a3ff','#61e2c5'],coral='#ff917b',gold='#ffdc83',white='#f6f8ff';
const ease=x=>1-(1-Math.min(1,Math.max(0,x)))**3;
const positions=[206,540,874];
const tokens=['The','sky','is'];
// Verified locally with the project's Whisper English BPE tokenizer, including leading spaces.
const ids=[464,6766,318];
const headings={
 inquiry:['What language','does an LLM understand?'],languages:['One prompt','two languages'],binary:['Inside the computer','zeros and ones'],
 composer:['Start with','a prompt'],fragments:['From text','to tokens'],identifiers:['Each token','has an ID'],
 vectors:['A list of numbers','represents a token'],connections:['Attention','connects the tokens'],
 prediction:['Predict','the next token'],weights:['Different weights','different influence'],
 choices:['The sky is…','what comes next?'],selection:['Select one token','add it to the text'],
 cycle:['One token','at a time'],recap:['From words','to numbers']
};
function Text({x=540,y,size=46,fill=white,italic=false,mono=false,children}){
 return <text x={x} y={y} fill={fill} textAnchor="middle" dominantBaseline="central" fontFamily={mono?'Menlo,monospace':italic?'Georgia,serif':'Arial,sans-serif'} fontWeight={italic?400:700} fontStyle={italic?'italic':'normal'} fontSize={size} letterSpacing={mono?2:-size*.025}>{children}</text>;
}
function Tag({x,y,width=254,height=124,fill,children,size=57,p=1}){
 return <g opacity={p} transform={'translate('+x+' '+(y+34*(1-p))+')'}>
   <rect x={-width/2} y={-height/2} width={width} height={height} rx={26} fill={fill}/>
   <Text x={0} y={0} size={size} fill="#0c1526">{children}</Text>
 </g>;
}
function Wire({d,p=1,color='#85c6ff'}){
 return <path d={d} stroke={color} strokeWidth={5} fill="none" strokeLinecap="round" pathLength={1} strokeDasharray="1" strokeDashoffset={1-p}/>;
}
export function Lesson({scene}){
 const {cue,elapsed:t,progress:f}=scene;
 const {type}=cue;
 const meaning=type==='vectors'&&cue.title==='information';
 const comparing=type==='choices'&&cue.title==='comparing';
 const pending=type==='prediction'&&cue.title==='next token';
 const [a,b]=meaning?['The representation','carries information']:comparing?['Two candidates','one next token']:pending?['A place for','the next token']:type==='fragments'&&cue.title==='whole word'?['A whole word','or part of a word']:headings[type];
 const appear=(delay=0)=>ease((t-delay)*2);
 const group=['fragments','identifiers','vectors','connections','prediction','recap'].includes(type);
 const split=type==='fragments'&&cue.title==='text'?ease((f-.12)*2):1;
 const move=['fragments','prediction'].includes(type)?0:1;
 const vectors=type==='vectors'||type==='recap';
 const choose=type==='selection';
 const example=cue.items?.length===2?cue.items:['blue','red'];
 return <svg width="1080" height="1000" viewBox="0 0 1080 1000">
  <g transform={'translate(0 '+(25*(1-appear()))+')'}>
    <Text y={106} size={Math.min(91,1640/a.length)}>{a}</Text>
    <Text y={212} size={Math.min(88,1850/b.length)} italic fill={colors[0]}>{b}</Text>
  </g>
  {type==='inquiry'&&<g>
    {[0,1,2].map(i=><ellipse key={i} cx={540} cy={615} rx={333} ry={142} stroke={colors[i]} strokeWidth="4" fill="none"
      transform={'rotate('+(i*60+t*11)+' 540 615)'} pathLength={1} strokeDasharray={1} strokeDashoffset={1-appear(i*.14)}/>)}
    <circle cx="540" cy="615" r="108" fill="#172b47" stroke="#5683aa" strokeWidth="3"/>
    <Text y={610} size={115} italic>?</Text>
  </g>}
  {type==='languages'&&<>
    <Tag x={540} y={434} width={433} fill={colors[0]}>Prompt</Tag>
    {['English','Hindi'].map((s,i)=><g key={s}><Wire d={'M540 496 V600 H'+(300+i*480)+' V694'} p={appear(.32+i*.2)} color={colors[i+1]}/>
    <Tag x={300+i*480} y={760} width={405} fill={colors[i+1]} p={appear(.9+i*.32)}>{s}</Tag></g>)}
  </>}
  {type==='binary'&&Array.from({length:48},(_,i)=>{
    const hi=(i+Math.floor(t*4))%7===0;
    return <g key={i} transform={'translate('+(155+110*(i%8))+' '+(380+101*Math.floor(i/8))+')'} opacity={appear(i*.018)}>
     <rect x="-43" y="-40" width="86" height="80" rx="16" fill={hi?colors[2]:'#162942'}/>
     <Text x={0} y={0} fill={hi?'#0b1523':colors[0]} mono>{(i+Math.floor(t*2+i*.34))%2}</Text>
    </g>
  })}
  {type==='composer'&&<>
    <rect x="66" y="366" width="948" height="409" rx="40" stroke="#486991" strokeWidth="3" fill="#0c172a"/>
    {colors.map((c,i)=><circle key={c} cx={130+i*38} cy={426} r="11" fill={c}/>)}
    <Text x={824} y={426} size={28} mono fill={colors[0]}>TEXT INPUT</Text>
    <Text y={583} size={84}>{'The sky is'.slice(0,Math.floor(Math.max(0,t-.3)*5))}<tspan fill={colors[2]} opacity={Math.floor(t*2)%2}>▏</tspan></Text>
    <path d="M121 712H957" stroke="#395272" strokeWidth="3"/>
    <circle cx="912" cy="692" r={53*appear(2)} fill={colors[2]}/><path d="M912 717V670l-20 20m20-20 20 20" fill="none" stroke="#0a1a29" strokeWidth="8" opacity={appear(2.2)}/>
  </>}
  {group&&tokens.map((s,i)=>{
    const x=540+(i-1)*(148+186*split),y=move?403:560;
    const p=appear(.3+i*.23);
    return <g key={s}>
      <rect x={x-132} y={y-65} width={264} height={130} rx={27} fill={colors[i]} opacity={split}/>
      <Text x={x} y={y} size={71} fill={split>.55?'#0b1526':white}>{s}</Text>
      {(vectors||type==='identifiers')&&<g opacity={p}>
        <Wire d={'M'+x+' 472V'+(vectors?545:650)} color={colors[i]} p={p}/>
        <Text x={x} y={vectors?593:720} fill={colors[i]} mono size={55}>{ids[i]}</Text>
        {vectors&&Array.from({length:8},(_,j)=>{
          const h=(35+110*Math.abs(Math.sin((i+1)*(j+2)*1.27)))*appear(.8+j*.055);
          return <rect key={j} x={x-119+30*j} y={832-h} width="21" height={h} rx="8" fill={colors[i]} opacity={meaning?.6+.4*Math.sin(j+t*3):.65}/>;
        })}
      </g>}
      {type==='connections'&&<>
        <Wire d={'M'+x+' 470 C'+x+' 655 540 563 540 760'} color={colors[i]} p={p}/>
        <circle cx={x} cy="470" r={10+6*Math.sin(t*4-i)} fill={colors[i]}/>
      </>}
    </g>
  })}
  {type==='fragments'&&<Text y={789} size={42} fill={colors[2]} mono>{cue.title==='text'?'TEXT  →  PIECES':'WHOLE WORD  /  WORD PART'}</Text>}
  {type==='connections'&&<Tag x={540} y={804} width={493} fill={colors[2]} p={appear(.95)}>Context</Tag>}
  {vectors&&<Text y={925} size={29} fill="#a5bbd4" mono>EXAMPLE IDs  /  ILLUSTRATIVE VECTORS</Text>}
  {type==='identifiers'&&<Text y={887} size={30} mono fill="#a5bbd4">WHISPER ENGLISH  /  TOKEN IDs</Text>}
  {type==='prediction'&&<g opacity={appear(.45)}>
    {pending&&<circle cx="540" cy="787" r={85+19*Math.sin(4*t)} stroke={gold} opacity=".25" fill="none" strokeWidth="4"/>}
    <Wire d="M540 639V711"  p={appear(.55)}/>
    <rect x="383" y="723" width="314" height="130" rx="30" stroke={gold} strokeDasharray="15 12" strokeWidth="5" fill="none" strokeDashoffset={-t*24}/>
    <Text y={787} size={75} fill={gold}>?</Text>
  </g>}
  {type==='weights'&&['More weight','Low weight'].map((v,i)=><g key={v} opacity={appear(i*1.65)}>
    <Text y={395+i*279} size={54}>{v}</Text>
    <rect x="146" y={465+i*279} width="788" height="62" rx="31" fill="#263955"/>
    <rect x="146" y={465+i*279} width={(i?231:664)*appear(.25+i*1.65)} height="62" rx="31" fill={i?coral:colors[2]}/>
  </g>)}
  {type==='weights'&&<Text y={917} size={30} mono fill="#a5bbd4">ILLUSTRATION</Text>}
  {(type==='choices'||choose)&&<>
    <Text y={437} size={77}>The sky is</Text>
    {example.map((s,i)=>{
      const k=choose?ease((f-.35)*2.7):0;
      return <g key={i} opacity={comparing?.77+.23*Math.sin(t*3+i*Math.PI):i?1-k:1}>
       <Wire d={'M540 523 V604 H'+(300+480*i)+'V706'} p={choose?1-k:appear(i*.5)} color={i?coral:colors[0]}/>
       <Tag x={300+i*480+240*k} y={775-155*k} width={374} fill={i?coral:colors[0]} p={choose?1:appear(.45+i*.65)}>{s}</Tag>
      </g>;
    })}
    {choose&&<Text y={872} mono fill={colors[2]} size={30}>EXAMPLE SELECTION</Text>}
  </>}
  {type==='cycle'&&<>
    {[0,1,2].map(i=>{
      const angle=(i*120-90)*Math.PI/180, x=540+262*Math.cos(angle),y=650+262*Math.sin(angle);
      return <g key={i}><path d="M540 388 A262 262 0 0 1 766.9 781" fill="none" stroke={colors[i]} strokeWidth="6" strokeDasharray="12 14" strokeDashoffset={-t*85} transform={'rotate('+(120*i)+' 540 650)'} opacity=".35"/>
        <Tag x={x} y={y} width={353} height={116} size={50} fill={colors[i]} p={appear(i*.28)}>{['Predict','Select','Append'][i]}</Tag></g>;
    })}
    <Text y={627} size={92} fill={colors[Math.floor(t*1.6)%3]}>↻</Text>
  </>}
 </svg>;
}
