/**
 * 100% Offline Medieval Dungeon Sound Effects & Procedural Lute Music (Web Audio API)
 */
let ctx: AudioContext | null = null;
let musicInterval: number | null = null;
let musicNoteIndex = 0;

function getAudio(): AudioContext | null {
  if (typeof window === 'undefined') return null;
  if (!ctx) {
    const AudioCtx =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    if (AudioCtx) ctx = new AudioCtx();
  }
  if (ctx && ctx.state === 'suspended') {
    ctx.resume().catch(() => {});
  }
  return ctx;
}

export function playDungeonSfx(
  kind: 'step' | 'sword' | 'gem' | 'hurt' | 'door' | 'ogre_down' | 'say' | 'win'
) {
  const audio = getAudio();
  if (!audio) return;
  const now = audio.currentTime;

  if (kind === 'step') {
    // Stone boot thud
    const osc = audio.createOscillator();
    const g = audio.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(145, now);
    osc.frequency.exponentialRampToValueAtTime(62, now + 0.075);
    g.gain.setValueAtTime(0.11, now);
    g.gain.exponentialRampToValueAtTime(0.001, now + 0.085);
    osc.connect(g).connect(audio.destination);
    osc.start(now);
    osc.stop(now + 0.09);
  } else if (kind === 'sword') {
    // Metallic sword slash + ring
    const osc = audio.createOscillator();
    const g = audio.createGain();
    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(880, now);
    osc.frequency.exponentialRampToValueAtTime(220, now + 0.12);
    g.gain.setValueAtTime(0.1, now);
    g.gain.exponentialRampToValueAtTime(0.001, now + 0.14);
    osc.connect(g).connect(audio.destination);
    osc.start(now);
    osc.stop(now + 0.15);
  } else if (kind === 'ogre_down') {
    // Heavy defeat impact + triumphant chime
    [130, 80].forEach((freq, i) => {
      const osc = audio.createOscillator();
      const g = audio.createGain();
      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(freq, now + i * 0.07);
      osc.frequency.exponentialRampToValueAtTime(45, now + i * 0.07 + 0.14);
      g.gain.setValueAtTime(0.1, now + i * 0.07);
      g.gain.exponentialRampToValueAtTime(0.001, now + i * 0.07 + 0.15);
      osc.connect(g).connect(audio.destination);
      osc.start(now + i * 0.07);
      osc.stop(now + i * 0.07 + 0.16);
    });
  } else if (kind === 'gem') {
    // Sparkling crystal gem pickup arpeggio
    [659.25, 880, 1174.66, 1318.5].forEach((freq, i) => {
      const osc = audio.createOscillator();
      const g = audio.createGain();
      osc.type = 'sine';
      const t = now + i * 0.055;
      osc.frequency.setValueAtTime(freq, t);
      g.gain.setValueAtTime(0.09, t);
      g.gain.exponentialRampToValueAtTime(0.001, t + 0.22);
      osc.connect(g).connect(audio.destination);
      osc.start(t);
      osc.stop(t + 0.24);
    });
  } else if (kind === 'hurt') {
    // Spike clang / ouch
    const osc = audio.createOscillator();
    const g = audio.createGain();
    osc.type = 'square';
    osc.frequency.setValueAtTime(210, now);
    osc.frequency.exponentialRampToValueAtTime(65, now + 0.22);
    g.gain.setValueAtTime(0.12, now);
    g.gain.exponentialRampToValueAtTime(0.001, now + 0.24);
    osc.connect(g).connect(audio.destination);
    osc.start(now);
    osc.stop(now + 0.25);
  } else if (kind === 'door') {
    // Mystical gate unlock shimmer
    [392, 493.88, 587.33, 783.99].forEach((freq, i) => {
      const osc = audio.createOscillator();
      const g = audio.createGain();
      osc.type = 'triangle';
      const t = now + i * 0.07;
      osc.frequency.setValueAtTime(freq, t);
      g.gain.setValueAtTime(0.09, t);
      g.gain.exponentialRampToValueAtTime(0.001, t + 0.28);
      osc.connect(g).connect(audio.destination);
      osc.start(t);
      osc.stop(t + 0.3);
    });
  } else if (kind === 'say') {
    const osc = audio.createOscillator();
    const g = audio.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(440, now);
    osc.frequency.exponentialRampToValueAtTime(580, now + 0.08);
    g.gain.setValueAtTime(0.07, now);
    g.gain.exponentialRampToValueAtTime(0.001, now + 0.1);
    osc.connect(g).connect(audio.destination);
    osc.start(now);
    osc.stop(now + 0.11);
  } else if (kind === 'win') {
    // Heroic medieval brass victory fanfare
    const notes = [
      { f: 523.25, t: 0, d: 0.16 },
      { f: 659.25, t: 0.12, d: 0.16 },
      { f: 783.99, t: 0.24, d: 0.18 },
      { f: 1046.5, t: 0.38, d: 0.45 },
    ];
    notes.forEach((n) => {
      const osc = audio.createOscillator();
      const g = audio.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(n.f, now + n.t);
      g.gain.setValueAtTime(0.12, now + n.t);
      g.gain.exponentialRampToValueAtTime(0.001, now + n.t + n.d);
      osc.connect(g).connect(audio.destination);
      osc.start(now + n.t);
      osc.stop(now + n.t + n.d + 0.02);
    });
  }
}

// Gentle medieval D-minor dungeon lute arpeggio
const LUTE_MELODY = [
  293.66, 349.23, 440.0, 523.25, 440.0, 349.23,
  261.63, 329.63, 392.0, 440.0, 392.0, 329.63,
  293.66, 349.23, 440.0, 587.33, 523.25, 440.0,
  220.0, 277.18, 329.63, 440.0, 329.63, 277.18,
];

export function setDungeonMusic(enabled: boolean) {
  if (!enabled) {
    if (musicInterval !== null) {
      window.clearInterval(musicInterval);
      musicInterval = null;
    }
    return;
  }
  if (musicInterval !== null) return;
  const playNote = () => {
    const audio = getAudio();
    if (!audio) return;
    const freq = LUTE_MELODY[musicNoteIndex % LUTE_MELODY.length];
    musicNoteIndex++;
    const now = audio.currentTime;
    const osc = audio.createOscillator();
    const g = audio.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(freq, now);
    g.gain.setValueAtTime(0.032, now);
    g.gain.exponentialRampToValueAtTime(0.0008, now + 0.42);
    osc.connect(g).connect(audio.destination);
    osc.start(now);
    osc.stop(now + 0.45);
  };
  playNote();
  musicInterval = window.setInterval(playNote, 360);
}
