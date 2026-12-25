import {env, pipeline} from '@huggingface/transformers';
import {resolve} from 'node:path';
import {readFileSync} from 'node:fs';

env.allowRemoteModels = false;
env.localModelPath = resolve('models') + '/';

export async function transcribe(path) {
  // FFmpeg writes 16 kHz, mono, little-endian signed PCM to this WAV.
  const wav = readFileSync(path);
  let pos = 12;
  while (pos + 8 <= wav.length && wav.toString('ascii', pos, pos+4) !== 'data') {
    const size = wav.readUInt32LE(pos+4);
    pos += 8 + size + size % 2;
  }
  if (pos + 8 >= wav.length) throw Error('Missing WAV samples');
  const samples = new Float32Array(wav.readUInt32LE(pos+4)/2);
  for (let i=0; i<samples.length; i++) samples[i] = wav.readInt16LE(pos+8+i*2)/32768;
  const asr = await pipeline('automatic-speech-recognition', 'whisper', {dtype:'q8',device:'cpu'});
  try {
    return await asr(samples, {chunk_length_s:30, stride_length_s:5, return_timestamps:'word'});
  } finally {
    await asr.dispose();
  }
}
