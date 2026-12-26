/**
 * Decodes an ArrayBuffer (from a local File or fetched Qari MP3) and downmixes + resamples
 * to 16 kHz mono Float32Array for Tilawa v6 inference and pre-lock priming.
 */
export async function decodeBufferTo16kMono(arrayBuf: ArrayBuffer): Promise<{ pcm16k: Float32Array; durationSec: number }> {
  const AudioCtx = window.AudioContext || (window as any).webkitAudioContext;
  const ctx = new AudioCtx();
  try {
    const decoded = await ctx.decodeAudioData(arrayBuf.slice(0));
    const numChannels = decoded.numberOfChannels;
    const srcLen = decoded.length;
    const srcRate = decoded.sampleRate;
    const durationSec = decoded.duration;

    const mono = new Float32Array(srcLen);
    for (let ch = 0; ch < numChannels; ch++) {
      const data = decoded.getChannelData(ch);
      for (let i = 0; i < srcLen; i++) {
        mono[i] += data[i] / numChannels;
      }
    }

    if (srcRate === 16000) {
      return { pcm16k: mono, durationSec };
    }

    const targetLen = Math.max(1, Math.round((srcLen * 16000) / srcRate));
    const pcm16k = new Float32Array(targetLen);
    const ratio = (srcLen - 1) / Math.max(1, targetLen - 1);
    for (let i = 0; i < targetLen; i++) {
      const pos = i * ratio;
      const idx = Math.floor(pos);
      const frac = pos - idx;
      const a = mono[idx] || 0;
      const b = mono[Math.min(idx + 1, srcLen - 1)] || a;
      pcm16k[i] = a + (b - a) * frac;
    }
    return { pcm16k, durationSec };
  } finally {
    try { await ctx.close(); } catch {}
  }
}

export async function decodeTo16kMono(file: File): Promise<{ pcm16k: Float32Array; durationSec: number }> {
  const buf = await file.arrayBuffer();
  return decodeBufferTo16kMono(buf);
}

/** Downsample a live mic Float32 chunk from native AudioContext rate to 16 kHz */
export function resampleChunkTo16k(input: Float32Array, srcRate: number): Float32Array {
  if (srcRate === 16000) {
    const copy = new Float32Array(input.length);
    copy.set(input);
    return copy;
  }
  const targetLen = Math.max(1, Math.round((input.length * 16000) / srcRate));
  const out = new Float32Array(targetLen);
  const ratio = (input.length - 1) / Math.max(1, targetLen - 1);
  for (let i = 0; i < targetLen; i++) {
    const pos = i * ratio;
    const idx = Math.floor(pos);
    const frac = pos - idx;
    const a = input[idx] || 0;
    const b = input[Math.min(idx + 1, input.length - 1)] || a;
    out[i] = a + (b - a) * frac;
  }
  return out;
}

/** Concatenates 16 kHz PCM chunks and encodes a universal 16-bit WAV Blob so users can hear their own recitation */
export function encodePcm16kToWavBlob(chunks: Float32Array[]): { blob: Blob; pcm16k: Float32Array } {
  let total = 0;
  for (const c of chunks) total += c.length;
  const pcm16k = new Float32Array(total);
  let offset = 0;
  for (const c of chunks) {
    pcm16k.set(c, offset);
    offset += c.length;
  }

  const sampleRate = 16000;
  const buffer = new ArrayBuffer(44 + total * 2);
  const view = new DataView(buffer);

  const writeStr = (off: number, s: string) => {
    for (let i = 0; i < s.length; i++) view.setUint8(off + i, s.charCodeAt(i));
  };

  writeStr(0, "RIFF");
  view.setUint32(4, 36 + total * 2, true);
  writeStr(8, "WAVE");
  writeStr(12, "fmt ");
  view.setUint32(16, 16, true); // PCM chunk size
  view.setUint16(20, 1, true); // PCM format
  view.setUint16(22, 1, true); // Mono
  view.setUint32(24, sampleRate, true);
  view.setUint32(28, sampleRate * 2, true); // byte rate
  view.setUint16(32, 2, true); // block align
  view.setUint16(34, 16, true); // bits per sample
  writeStr(36, "data");
  view.setUint32(40, total * 2, true);

  let pos = 44;
  for (let i = 0; i < total; i++) {
    const clamped = Math.max(-1, Math.min(1, pcm16k[i]));
    view.setInt16(pos, clamped < 0 ? clamped * 0x8000 : clamped * 0x7fff, true);
    pos += 2;
  }

  return { blob: new Blob([buffer], { type: "audio/wav" }), pcm16k };
}

let chimeCtx: AudioContext | null = null;
export function playSoftAlertTone(isHifz: boolean) {
  try {
    const AudioCtx = window.AudioContext || (window as any).webkitAudioContext;
    if (!chimeCtx || chimeCtx.state === "closed") chimeCtx = new AudioCtx();
    if (chimeCtx.state === "suspended") void chimeCtx.resume();
    const osc = chimeCtx.createOscillator();
    const gain = chimeCtx.createGain();
    osc.type = "sine";
    osc.frequency.value = isHifz ? 370 : 495;
    gain.gain.setValueAtTime(0.0001, chimeCtx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.06, chimeCtx.currentTime + 0.02);
    gain.gain.exponentialRampToValueAtTime(0.0001, chimeCtx.currentTime + 0.16);
    osc.connect(gain);
    gain.connect(chimeCtx.destination);
    osc.start();
    osc.stop(chimeCtx.currentTime + 0.17);
  } catch {}
}

export function formatTimeSec(sec: number): string {
  const s = Math.max(0, Math.floor(sec));
  const m = Math.floor(s / 60);
  const rem = s % 60;
  return `${m}:${String(rem).padStart(2, "0")}`;
}
