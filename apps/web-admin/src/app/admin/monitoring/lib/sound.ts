// Alert sonoro SOS — Web Audio API (tanpa file audio eksternal).
// Aturan spesifikasi: suara HANYA diputar ketika SOS BARU masuk,
// tidak boleh berbunyi terus-menerus. Operator bisa mematikan (mute).

let ctx: AudioContext | null = null;
let unlocked = false;

function getCtx(): AudioContext | null {
  if (typeof window === 'undefined') return null;
  const AC = window.AudioContext || (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
  if (!AC) return null;
  if (!ctx) ctx = new AC();
  return ctx;
}

/** Panggil sekali saat interaksi pertama user (kebijakan autoplay browser). */
export function unlockAudio(): void {
  const c = getCtx();
  if (c && c.state === 'suspended') {
    void c.resume().then(() => {
      unlocked = true;
    });
  } else if (c) {
    unlocked = true;
  }
}

function beep(c: AudioContext, startAt: number, freq: number, duration: number, gain = 0.15): void {
  const osc = c.createOscillator();
  const g = c.createGain();
  osc.type = 'square';
  osc.frequency.value = freq;
  g.gain.setValueAtTime(0, startAt);
  g.gain.linearRampToValueAtTime(gain, startAt + 0.02);
  g.gain.setValueAtTime(gain, startAt + duration - 0.03);
  g.gain.linearRampToValueAtTime(0, startAt + duration);
  osc.connect(g);
  g.connect(c.destination);
  osc.start(startAt);
  osc.stop(startAt + duration);
}

/**
 * Putar alert SOS (3 nada pendek "beep-beep-beep").
 * Aman dipanggil berulang; bila AudioContext belum ter-unlock karena
 * kebijakan autoplay, panggilan ini no-op (toast visual tetap muncul).
 */
export function playSosAlert(): void {
  const c = getCtx();
  if (!c) return;
  if (c.state === 'suspended') {
    if (!unlocked) return;
    void c.resume();
  }
  const t = c.currentTime + 0.02;
  beep(c, t, 880, 0.18);
  beep(c, t + 0.25, 880, 0.18);
  beep(c, t + 0.5, 1174.66, 0.28, 0.18);
}
