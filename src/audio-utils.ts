/**
 * Decodes any user audio file (MP3, WAV, M4A, OGG, Opus) directly in the browser
 * and downmixes + resamples to lightweight 16 kHz mono Float32Array (32 KB/sec),
 * ready for Tilawa's 16x real-time lookahead scanner.
 */
export async function decodeTo16kMono(file: File): Promise<{ pcm16k: Float32Array; durationSec: number }> {
  const arrayBuf = await file.arrayBuffer();
  const AudioCtx = window.AudioContext || (window as any).webkitAudioContext;
  const ctx = new AudioCtx();
  try {
    const decoded = await ctx.decodeAudioData(arrayBuf);
    const numChannels = decoded.numberOfChannels;
    const srcLen = decoded.length;
    const srcRate = decoded.sampleRate;
    const durationSec = decoded.duration;

    // Mix down to mono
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

    // Fast linear resample to 16 kHz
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

/** Gentle, non-intrusive soft chime when a live mistake is detected */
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
