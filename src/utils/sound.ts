// Synthesized lightweight Web Audio SFX + Focus Brown/Rain Noise (zero external audio files needed)

let audioCtx: AudioContext | null = null;
let noiseNode: AudioNode | null = null;
let noiseGain: GainNode | null = null;

function getCtx(): AudioContext | null {
  if (typeof window === 'undefined') return null;
  if (!audioCtx) {
    const AudioContextClass =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!AudioContextClass) return null;
    audioCtx = new AudioContextClass();
  }
  if (audioCtx.state === 'suspended') {
    audioCtx.resume().catch(() => {});
  }
  return audioCtx;
}

export function playTone(type: 'correct' | 'wrong' | 'combo' | 'flip' | 'complete' | 'alarm', enabled: boolean) {
  if (!enabled) return;
  const ctx = getCtx();
  if (!ctx) return;

  const now = ctx.currentTime;

  const beep = (freq: number, startOffset: number, duration: number, vol = 0.08, wave: OscillatorType = 'sine') => {
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = wave;
    osc.frequency.setValueAtTime(freq, now + startOffset);
    gain.gain.setValueAtTime(0.0001, now + startOffset);
    gain.gain.exponentialRampToValueAtTime(vol, now + startOffset + 0.015);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + startOffset + duration);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now + startOffset);
    osc.stop(now + startOffset + duration + 0.02);
  };

  switch (type) {
    case 'correct':
      beep(523.25, 0, 0.11, 0.07, 'triangle');
      beep(659.25, 0.08, 0.16, 0.08, 'triangle');
      break;
    case 'combo':
      beep(523.25, 0, 0.09, 0.07, 'triangle');
      beep(659.25, 0.07, 0.09, 0.07, 'triangle');
      beep(783.99, 0.14, 0.18, 0.09, 'triangle');
      break;
    case 'wrong':
      beep(240, 0, 0.14, 0.07, 'sawtooth');
      beep(190, 0.11, 0.18, 0.06, 'sawtooth');
      break;
    case 'flip':
      beep(420, 0, 0.05, 0.04, 'sine');
      break;
    case 'complete':
      beep(523.25, 0, 0.12, 0.08, 'triangle');
      beep(659.25, 0.1, 0.12, 0.08, 'triangle');
      beep(783.99, 0.2, 0.12, 0.08, 'triangle');
      beep(1046.5, 0.3, 0.3, 0.09, 'triangle');
      break;
    case 'alarm':
      beep(880, 0, 0.18, 0.1, 'sine');
      beep(880, 0.25, 0.18, 0.1, 'sine');
      beep(1046.5, 0.5, 0.32, 0.1, 'sine');
      break;
  }
}

export function setAmbientNoise(active: boolean, volume = 0.08) {
  const ctx = getCtx();
  if (!ctx) return;

  if (!active) {
    if (noiseNode) {
      try {
        noiseNode.disconnect();
      } catch {
        // ignore
      }
      noiseNode = null;
    }
    if (noiseGain) {
      try {
        noiseGain.disconnect();
      } catch {
        // ignore
      }
      noiseGain = null;
    }
    return;
  }

  if (noiseNode) return; // already running

  // Soft brown noise (warm night rain feel)
  const bufferSize = ctx.sampleRate * 3;
  const buffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
  const output = buffer.getChannelData(0);
  let lastOut = 0.0;
  for (let i = 0; i < bufferSize; i++) {
    const white = Math.random() * 2 - 1;
    output[i] = (lastOut + 0.02 * white) / 1.02;
    lastOut = output[i];
    output[i] *= 2.8;
  }

  const source = ctx.createBufferSource();
  source.buffer = buffer;
  source.loop = true;

  const filter = ctx.createBiquadFilter();
  filter.type = 'lowpass';
  filter.frequency.value = 520;

  const gain = ctx.createGain();
  gain.gain.value = volume;

  source.connect(filter);
  filter.connect(gain);
  gain.connect(ctx.destination);
  source.start();

  noiseNode = source;
  noiseGain = gain;
}

export function speakVietnamese(text: string) {
  if (typeof window === 'undefined' || !('speechSynthesis' in window)) return;
  window.speechSynthesis.cancel();
  const clean = text
    .replace(/\$\$?([^$]+)\$\$?/g, '$1')
    .replace(/\*\*/g, '')
    .replace(/\\frac\{([^}]+)\}\{([^}]+)\}/g, '$1 phần $2')
    .replace(/\\text\{([^}]+)\}/g, '$1')
    .replace(/\\cdot|\\times/g, ' nhân ')
    .replace(/\\Omega/g, ' ôm ')
    .replace(/\\rho/g, ' rô ')
    .replace(/\\mathcal\{P\}/g, ' P ')
    .replace(/[\\{}]/g, ' ');

  const utter = new SpeechSynthesisUtterance(clean);
  utter.lang = 'vi-VN';
  utter.rate = 1.02;
  window.speechSynthesis.speak(utter);
}
