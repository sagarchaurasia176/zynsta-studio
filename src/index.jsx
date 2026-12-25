import React from 'react';
import {Composition,registerRoot} from 'remotion';
import {Edit} from './Edit';
function Root(){
  return <Composition id="LinkedIn" component={Edit} fps={30} width={1080} height={1920}
    defaultProps={{clips:[{from:0,length:30}],words:[],opts:{}}}
    calculateMetadata={({props})=>({durationInFrames:props.clips.reduce((sum,c)=>sum+c.length,0)})}/>;
}
registerRoot(Root);
