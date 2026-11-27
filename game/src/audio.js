// All sound is synthesized with WebAudio: no audio files, no network. A tiny step sequencer
// plays a cheerful autumn melody while running, and one-shot blips cover jumps, corn, stumbles,
// knives, hiding and the two endings. Audio starts only after a user gesture (browsers demand
// it); until then every call is a safe no-op.

const NOTE_FREQUENCIES = {
  C4: 261.63, D4: 293.66, E4: 329.63, F4: 349.23, G4: 392.0, A4: 440.0, B4: 493.88,
  C5: 523.25, D5: 587.33, E5: 659.25, F5: 698.46, G5: 783.99, A5: 880.0,
};

/** The running tune: two bars of a harvest jig, melody over a bass line, looped. */
const MELODY = [
  'E4', 'G4', 'A4', 'G4', 'E4', 'C4', 'D4', 'E4',
  'F4', 'A4', 'G4', 'E4', 'D4', 'C4', 'D4', null,
  'E4', 'G4', 'A4', 'C5', 'A4', 'G4', 'E4', 'D4',
  'C4', 'D4', 'E4', 'D4', 'C4', null, 'G4', null,
];
const BASS = [
  'C4', null, 'G4', null, 'A4', null, 'G4', null,
  'F4', null, 'C4', null, 'G4', null, 'G4', null,
  'C4', null, 'G4', null, 'A4', null, 'G4', null,
  'F4', null, 'G4', null, 'C4', null, 'G4', null,
];
const STEP_SECONDS = 0.16;

export function createAudio() {
  let context = null;
  let master = null;
  let musicGain = null;
  let musicTimer = null;
  let stepIndex = 0;
  let muted = false;

  function ensureContext() {
    if (context) return true;
    try {
      const AudioContext = window.AudioContext || window.webkitAudioContext;
      if (!AudioContext) return false;
      context = new AudioContext();
      master = context.createGain();
      master.gain.value = 0.5;
      master.connect(context.destination);
      musicGain = context.createGain();
      musicGain.gain.value = 0.14;
      musicGain.connect(master);
      return true;
    } catch {
      return false;
    }
  }

  /** Resume (or create) the context from a user gesture. */
  function unlock() {
    if (ensureContext() && context.state === 'suspended') context.resume().catch(() => {});
  }

  function tone({ frequency, at = 0, duration = 0.12, type = 'sine', volume = 0.5, slideTo = null, destination = null }) {
    if (!context || muted) return;
    const when = context.currentTime + at;
    const oscillator = context.createOscillator();
    const gain = context.createGain();
    oscillator.type = type;
    oscillator.frequency.setValueAtTime(frequency, when);
    if (slideTo !== null) oscillator.frequency.exponentialRampToValueAtTime(Math.max(1, slideTo), when + duration);
    gain.gain.setValueAtTime(0, when);
    gain.gain.linearRampToValueAtTime(volume, when + 0.008);
    gain.gain.exponentialRampToValueAtTime(0.001, when + duration);
    oscillator.connect(gain);
    gain.connect(destination ?? master);
    oscillator.start(when);
    oscillator.stop(when + duration + 0.05);
  }

  function playMusicStep() {
    if (!context || muted) return;
    const note = MELODY[stepIndex % MELODY.length];
    const bass = BASS[stepIndex % BASS.length];
    if (note) tone({ frequency: NOTE_FREQUENCIES[note], duration: STEP_SECONDS * 0.95, type: 'triangle', volume: 0.5, destination: musicGain });
    if (bass) tone({ frequency: NOTE_FREQUENCIES[bass] / 2, duration: STEP_SECONDS * 1.8, type: 'sine', volume: 0.55, destination: musicGain });
    stepIndex += 1;
  }

  return {
    unlock,
    toggleMute() {
      muted = !muted;
      if (master) master.gain.value = muted ? 0 : 0.5;
      return muted;
    },
    startMusic() {
      if (!ensureContext() || musicTimer !== null) return;
      musicTimer = window.setInterval(playMusicStep, STEP_SECONDS * 1000);
    },
    stopMusic() {
      if (musicTimer !== null) {
        window.clearInterval(musicTimer);
        musicTimer = null;
      }
    },
    /** A quick two-note gobble when the turkey jumps. */
    gobble() {
      tone({ frequency: 320, duration: 0.09, type: 'square', volume: 0.22, slideTo: 520 });
      tone({ frequency: 520, at: 0.08, duration: 0.1, type: 'square', volume: 0.2, slideTo: 260 });
    },
    /** A bright chirp for a corn kernel, higher for golden corn. */
    pickup(golden) {
      tone({ frequency: golden ? 1320 : 880, duration: 0.09, type: 'sine', volume: 0.4 });
      tone({ frequency: golden ? 1760 : 1174, at: 0.06, duration: 0.12, type: 'sine', volume: 0.35 });
    },
    /** A dull thud and a low grunt for a stumble. */
    stumble() {
      tone({ frequency: 140, duration: 0.18, type: 'sawtooth', volume: 0.45, slideTo: 70 });
      tone({ frequency: 90, at: 0.05, duration: 0.22, type: 'square', volume: 0.25, slideTo: 55 });
    },
    /** A slicing whoosh as the farmer throws a knife. */
    knifeThrow() {
      tone({ frequency: 1400, duration: 0.16, type: 'sawtooth', volume: 0.14, slideTo: 300 });
    },
    /** A soft rustle when the turkey slips into a haystack. */
    hide() {
      tone({ frequency: 900, duration: 0.12, type: 'triangle', volume: 0.16, slideTo: 500 });
      tone({ frequency: 600, at: 0.1, duration: 0.14, type: 'triangle', volume: 0.14, slideTo: 350 });
    },
    /** A short descending sting when the farmer catches the turkey. */
    caught() {
      tone({ frequency: 392, duration: 0.22, type: 'sawtooth', volume: 0.4 });
      tone({ frequency: 311, at: 0.2, duration: 0.22, type: 'sawtooth', volume: 0.4 });
      tone({ frequency: 233, at: 0.4, duration: 0.5, type: 'sawtooth', volume: 0.45, slideTo: 180 });
    },
    /** A rising fanfare when the turkey reaches the forest gate. */
    escaped() {
      const notes = [523.25, 659.25, 783.99, 1046.5];
      notes.forEach((frequency, index) => {
        tone({ frequency, at: index * 0.13, duration: 0.22, type: 'triangle', volume: 0.45 });
      });
      tone({ frequency: 1318.5, at: 0.55, duration: 0.5, type: 'triangle', volume: 0.45 });
    },
    /** A soft click for menu confirmations. */
    click() {
      tone({ frequency: 660, duration: 0.06, type: 'sine', volume: 0.3 });
    },
  };
}
