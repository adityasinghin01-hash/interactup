// Microphone → a number from 0 to 1. The sound is measured in the browser and thrown away.
import { sound } from './sound.js';
export async function listen() {
  if (!navigator.mediaDevices?.getUserMedia) throw new Error('no mic');
  const stream = await navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: true, noiseSuppression: true, autoGainControl: true } });
  const off = () => stream.getTracks().forEach(t => t.stop());
  try { const src = sound.ctx.createMediaStreamSource(stream), m = meter(src); return { level: m, stop() { off(); src.disconnect(); } }; } catch (e) { off(); throw e; }
}
export function meter(node, gain = 1) {
  const an = sound.ctx.createAnalyser(); an.fftSize = 1024; an.smoothingTimeConstant = .2; node.connect(an); const b = new Float32Array(1024); let floor = .006, peak = .08;
  return () => { an.getFloatTimeDomainData(b); let s = 0; for (const v of b) s += v * v; const r = Math.sqrt(s / b.length) * gain; floor += (r - floor) * (r < floor ? .1 : .0015); peak = Math.max(.06, Math.max(r, peak * .9975)); return Math.max(0, Math.min(1, (r - floor * 1.6) / (peak - floor * 1.6))) ** .7; };
}
