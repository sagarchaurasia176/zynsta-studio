import React from 'react';
import {AbsoluteFill,Composition,registerRoot,useCurrentFrame} from 'remotion';
import {Motion} from './Motion';
const cards=[
  ['network','Large language model'],['tokens','Tokenization',['I','love','AI']],
  ['flow','API request',['Client','Server','Response']],['list','Inside a container',['App','Libraries','Runtime']],
  ['bars','Vector embeddings'],['terminal','Python',['print("Hello, world!")']],
  ['compare','Where does it run?',['Local','Cloud']],['metric','95%',['Illustrative example']],
  ['title','Next-token prediction']
];
function Demo(){
 const f=useCurrentFrame(),n=Math.floor(f/100);
 const [type,title,items]=cards[n];
 return <AbsoluteFill style={{fontFamily:'Arial',background:'radial-gradient(circle at top right,#2555bc,#080f22 70%)',color:'white'}}>
   <div style={{position:'absolute',top:535,left:85,fontSize:32,letterSpacing:6}}>ZYNSTA   /   MOTION STUDIES</div>
   <Motion cue={{type,title,items,at:0}} time={f%100/30} color="#ffdf35" top={750}/>
   <div style={{position:'absolute',bottom:540,left:85,fontSize:48,fontWeight:700}}>{'0'+(n+1)+'   /   '+type.toUpperCase()}</div>
 </AbsoluteFill>;
}
registerRoot(()=> <Composition id="Showcase" component={Demo} durationInFrames={900} fps={30} width={1080} height={1920}/>);
