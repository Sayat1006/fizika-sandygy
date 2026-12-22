let ac: AudioContext | null = null;
const tone = (f: number, at: number, d: number, v = 0.12, type: OscillatorType = 'triangle') => { const o = ac!.createOscillator(), g = ac!.createGain(), t = ac!.currentTime + at; o.type = type; o.frequency.value = f; g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(v, t + 0.02); g.gain.exponentialRampToValueAtTime(0.001, t + d); o.connect(g).connect(ac!.destination); o.start(t); o.stop(t + d); };
/** Қысқа дыбыс: көше жанды, шам күйді, ток аз */
export function play(k: 'ok' | 'burn' | 'dim') {
  try {
    ac ||= new AudioContext(); void ac.resume();
    if (k === 'ok') [392, 494, 587, 784].forEach((f, i) => tone(f, i * 0.2, 0.7)); else if (k === 'dim') { tone(196, 0, 0.5); tone(165, 0.25, 0.7); }
    else for (let i = 0; i < 4; i++) { const n = ac.createBufferSource(), b = ac.createBuffer(1, 4000, ac.sampleRate), a = b.getChannelData(0), g = ac.createGain(); for (let j = 0; j < 4000; j++) a[j] = (Math.random() * 2 - 1) * (1 - j / 4000) ** 3; n.buffer = b; g.gain.value = 0.25; n.connect(g).connect(ac.destination); n.start(ac.currentTime + 0.55 + i * 0.22); }
  } catch { /* дыбыссыз да жұмыс істейді */ }
}
