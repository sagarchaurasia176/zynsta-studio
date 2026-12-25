import React from 'react';
import {Composition,registerRoot} from 'remotion';
import {Film} from './Film';
registerRoot(()=> <Composition id="InsideLLMs" component={Film} width={1920} height={1080} fps={30} durationInFrames={1590}/>);
