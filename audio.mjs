import FFT from 'fft.js';
import {readFileSync,writeFileSync} from 'node:fs';

// Overlap-add spectral suppression. Estimate stationary noise from the
// quietest frames, then cap attenuation to avoid metallic speech.
export function suppress(file) {
  const wav=readFileSync(file);
  let pos=12;
  while(pos+8<wav.length && wav.toString('ascii',pos,pos+4)!=='data'){
    const size=wav.readUInt32LE(pos+4);
    pos+=8+size+(size%2);
  }
  if(pos+8>=wav.length)throw Error('Missing WAV samples');
  const pcm=new Int16Array(wav.buffer,wav.byteOffset+pos+8,wav.readUInt32LE(pos+4)/2);
  const n=2048, hop=n/2, fft=new FFT(n);
  const win=Float64Array.from({length:n},(_,i)=>Math.sin(Math.PI*(i+.5)/n));
  const frame=new Float64Array(n),freq=fft.createComplexArray(),inverse=fft.createComplexArray();
  const noise=new Float64Array(hop+1),gain=new Float64Array(hop+1).fill(1);
  function analyze(start){
    for(let i=0;i<n;i++) frame[i]=(pcm[start+i]??0)*win[i];
    fft.realTransform(freq,frame);
  }
  const quiet=[];
  for(let start=0;start+n<=pcm.length;start+=hop){
    let energy=0;
    for(let i=0;i<n;i+=4)energy+=pcm[start+i]**2;
    if(energy>0)quiet.push({start,energy});
  }
  quiet.sort((a,b)=>a.energy-b.energy);
  const refs=quiet.slice(0,Math.min(180,Math.ceil(quiet.length*.12)));
  for(const {start} of refs){
    analyze(start);
    for(let k=0;k<=hop;k++)noise[k]+=(freq[2*k]**2+freq[2*k+1]**2)/refs.length;
  }
  const out=new Float32Array(pcm.length);
  for(let start=-hop;start<pcm.length;start+=hop){
    analyze(start);
    for(let k=0;k<=hop;k++){
      const power=freq[2*k]**2+freq[2*k+1]**2;
      const target=Math.max(.32,1-1.45*noise[k]/(power+1));
      gain[k]+=(target-gain[k])*(target>gain[k]?.9:.35);
      freq[2*k]*=gain[k];freq[2*k+1]*=gain[k];
    }
    fft.completeSpectrum(freq);
    fft.inverseTransform(inverse,freq);
    for(let i=Math.max(0,-start);i<n&&i+start<pcm.length;i++)out[start+i]+=inverse[2*i]*win[i];
  }
  for(let i=0;i<pcm.length;i++)pcm[i]=Math.max(-32768,Math.min(32767,Math.round(out[i])));
  writeFileSync(file,wav);
}
