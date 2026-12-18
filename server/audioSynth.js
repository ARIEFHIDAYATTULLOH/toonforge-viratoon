import fs from 'node:fs';

const SAMPLE_RATE = 44100;

const MOOD_CONFIGS = {
  'whimsical-marimba': {
    bpm: 112,
    scale: [261.63, 293.66, 329.63, 392.0, 440.0, 523.25, 587.33, 659.25], // C major pentatonic
    chords: [
      [130.81, 164.81, 196.0],
      [174.61, 220.0, 261.63],
      [196.0, 246.94, 293.66],
      [164.81, 196.0, 246.94]
    ],
    timbre: 'marimba'
  },
  'lofi-cartoon': {
    bpm: 88,
    scale: [220.0, 261.63, 293.66, 329.63, 392.0, 440.0, 523.25, 587.33], // A minor pentatonic
    chords: [
      [110.0, 130.81, 164.81, 196.0],
      [146.83, 174.61, 220.0, 261.63],
      [130.81, 164.81, 196.0, 246.94],
      [164.81, 196.0, 246.94, 293.66]
    ],
    timbre: 'rhodes'
  },
  'cosmic-wonder': {
    bpm: 102,
    scale: [293.66, 329.63, 369.99, 440.0, 493.88, 587.33, 659.25, 739.99], // D major pentatonic
    chords: [
      [146.83, 185.0, 220.0],
      [123.47, 146.83, 185.0],
      [196.0, 246.94, 293.66],
      [164.81, 220.0, 277.18]
    ],
    timbre: 'synth'
  },
  'retro-swing': {
    bpm: 120,
    scale: [261.63, 293.66, 311.13, 329.63, 392.0, 440.0, 466.16, 523.25], // Swing bluesy C
    chords: [
      [130.81, 164.81, 196.0],
      [174.61, 220.0, 261.63],
      [146.83, 174.61, 220.0],
      [196.0, 246.94, 293.66]
    ],
    timbre: 'pluck'
  },
  'cozy-adventure': {
    bpm: 106,
    scale: [246.94, 293.66, 329.63, 392.0, 440.0, 493.88, 587.33, 659.25], // G major pentatonic
    chords: [
      [196.0, 246.94, 293.66],
      [164.81, 196.0, 246.94],
      [130.81, 164.81, 196.0],
      [146.83, 185.0, 220.0]
    ],
    timbre: 'marimba'
  }
};

function writeWavFile(filePath, leftFloat, rightFloat, sampleRate = SAMPLE_RATE) {
  const numSamples = leftFloat.length;
  const numChannels = 2;
  const bytesPerSample = 2;
  const dataSize = numSamples * numChannels * bytesPerSample;
  const buffer = Buffer.alloc(44 + dataSize);

  buffer.write('RIFF', 0);
  buffer.writeUInt32LE(36 + dataSize, 4);
  buffer.write('WAVE', 8);
  buffer.write('fmt ', 12);
  buffer.writeUInt32LE(16, 16);
  buffer.writeUInt16LE(1, 20); // PCM
  buffer.writeUInt16LE(numChannels, 22);
  buffer.writeUInt32LE(sampleRate, 24);
  buffer.writeUInt32LE(sampleRate * numChannels * bytesPerSample, 28);
  buffer.writeUInt16LE(numChannels * bytesPerSample, 32);
  buffer.writeUInt16LE(16, 34);
  buffer.write('data', 36);
  buffer.writeUInt32LE(dataSize, 40);

  let offset = 44;
  for (let i = 0; i < numSamples; i++) {
    const l = Math.max(-1, Math.min(1, leftFloat[i]));
    const r = Math.max(-1, Math.min(1, rightFloat[i]));
    buffer.writeInt16LE(Math.round(l * 32767), offset);
    buffer.writeInt16LE(Math.round(r * 32767), offset + 2);
    offset += 4;
  }

  fs.writeFileSync(filePath, buffer);
}

function addSfxCue(left, right, startSec, cueType) {
  const startIdx = Math.floor(startSec * SAMPLE_RATE);
  if (startIdx < 0 || startIdx >= left.length || !cueType || cueType === 'none') return;

  const mixSample = (idx, valL, valR) => {
    if (idx >= 0 && idx < left.length) {
      left[idx] += valL;
      right[idx] += valR;
    }
  };

  if (cueType === 'pop') {
    const len = Math.floor(0.14 * SAMPLE_RATE);
    for (let i = 0; i < len; i++) {
      const t = i / SAMPLE_RATE;
      const freq = 320 + t * 2400;
      const env = Math.exp(-t * 28);
      const s = Math.sin(2 * Math.PI * freq * t) * env * 0.34;
      mixSample(startIdx + i, s, s);
    }
  } else if (cueType === 'boing') {
    // Classic super-bouncy rubber cartoon spring!
    const len = Math.floor(0.55 * SAMPLE_RATE);
    for (let i = 0; i < len; i++) {
      const t = i / SAMPLE_RATE;
      const freq = 165 + Math.sin(t * 36) * 115 + t * 340;
      const env = Math.min(1, t * 80) * Math.exp(-t * 5.2);
      const s = (Math.sin(2 * Math.PI * freq * t) + 0.35 * Math.sin(4 * Math.PI * freq * t)) * env * 0.34;
      mixSample(startIdx + i, s, s);
    }
  } else if (cueType === 'slide-whistle') {
    // Classic hilarious kids cartoon slide whistle up-then-down!
    const len = Math.floor(0.52 * SAMPLE_RATE);
    for (let i = 0; i < len; i++) {
      const t = i / SAMPLE_RATE;
      const p = i / len;
      const freq = p < 0.55 ? 480 + (p / 0.55) * 980 : 1460 - ((p - 0.55) / 0.45) * 840;
      const env = Math.sin(p * Math.PI) * 0.28;
      const s = Math.sin(2 * Math.PI * freq * t) * env;
      mixSample(startIdx + i, s, s);
    }
  } else if (cueType === 'giggle') {
    // Bubbly playful xylophone giggle burst!
    const notes = [659.25, 783.99, 987.77, 783.99, 1046.5, 1318.5];
    notes.forEach((freq, nIdx) => {
      const nStart = startIdx + Math.floor(nIdx * 0.065 * SAMPLE_RATE);
      const len = Math.floor(0.18 * SAMPLE_RATE);
      for (let i = 0; i < len; i++) {
        const t = i / SAMPLE_RATE;
        const env = Math.min(1, t * 120) * Math.exp(-t * 16);
        const s = Math.sin(2 * Math.PI * freq * t) * env * 0.24;
        mixSample(nStart + i, s, s);
      }
    });
  } else if (cueType === 'honk') {
    // Silly double cartoon clown-horn honk-honk!
    [0, 0.19].forEach((offsetSec) => {
      const hStart = startIdx + Math.floor(offsetSec * SAMPLE_RATE);
      const len = Math.floor(0.15 * SAMPLE_RATE);
      for (let i = 0; i < len; i++) {
        const t = i / SAMPLE_RATE;
        const env = Math.min(1, t * 90) * Math.min(1, (0.15 - t) * 40);
        const f = 310 + Math.sin(t * 45) * 18;
        const s = (Math.sin(2 * Math.PI * f * t) + 0.6 * Math.sin(6 * Math.PI * f * t) + 0.35 * Math.sin(10 * Math.PI * f * t)) * env * 0.16;
        mixSample(hStart + i, s, s);
      }
    });
  } else if (cueType === 'splat') {
    // Goofy cartoon bloop-splat!
    const len = Math.floor(0.28 * SAMPLE_RATE);
    for (let i = 0; i < len; i++) {
      const t = i / SAMPLE_RATE;
      const freq = 420 * Math.exp(-t * 9) + 95;
      const noise = (Math.random() * 2 - 1) * Math.exp(-t * 18) * 0.18;
      const env = Math.exp(-t * 10);
      const s = (Math.sin(2 * Math.PI * freq * t) * env * 0.28) + noise;
      mixSample(startIdx + i, s, s);
    }
  } else if (cueType === 'sparkle' || cueType === 'chime') {
    const notes = cueType === 'sparkle' ? [880, 1174.66, 1318.5, 1760] : [523.25, 659.25, 783.99];
    notes.forEach((freq, nIdx) => {
      const nStart = startIdx + Math.floor(nIdx * 0.08 * SAMPLE_RATE);
      const len = Math.floor(0.45 * SAMPLE_RATE);
      for (let i = 0; i < len; i++) {
        const t = i / SAMPLE_RATE;
        const env = Math.exp(-t * 8.5);
        const s = (Math.sin(2 * Math.PI * freq * t) + 0.3 * Math.sin(4 * Math.PI * freq * t)) * env * 0.16;
        mixSample(nStart + i, s * (nIdx % 2 === 0 ? 1 : 0.75), s * (nIdx % 2 === 0 ? 0.75 : 1));
      }
    });
  } else if (cueType === 'fanfare') {
    const notes = [523.25, 659.25, 783.99, 1046.5];
    notes.forEach((freq, nIdx) => {
      const nStart = startIdx + Math.floor(nIdx * 0.12 * SAMPLE_RATE);
      const len = Math.floor(0.65 * SAMPLE_RATE);
      for (let i = 0; i < len; i++) {
        const t = i / SAMPLE_RATE;
        const env = Math.min(1, t * 40) * Math.exp(-t * 4.5);
        const s = (Math.sin(2 * Math.PI * freq * t) + 0.35 * Math.sin(2 * Math.PI * freq * 1.5 * t)) * env * 0.18;
        mixSample(nStart + i, s, s);
      }
    });
  } else if (cueType === 'whoosh') {
    const len = Math.floor(0.32 * SAMPLE_RATE);
    let lp = 0;
    for (let i = 0; i < len; i++) {
      const t = i / SAMPLE_RATE;
      const p = i / len;
      const noise = Math.random() * 2 - 1;
      const cutoff = 0.02 + Math.sin(p * Math.PI) * 0.18;
      lp = lp + cutoff * (noise - lp);
      const env = Math.sin(p * Math.PI) * 0.32;
      mixSample(startIdx + i, lp * env, lp * env);
    }
  }
}

function createSeededRng(seed) {
  let a = (seed >>> 0) || 1337;
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function generateProceduralMusicAndSfxWav({
  outputPath,
  durationSeconds,
  mood = 'whimsical-marimba',
  musicSeed = 42,
  sceneCues = [] // [{ startSec, sfxCue }]
}) {
  const cfg = MOOD_CONFIGS[mood] || MOOD_CONFIGS['whimsical-marimba'];
  const rng = createSeededRng(musicSeed);
  const totalSamples = Math.ceil(durationSeconds * SAMPLE_RATE);
  const left = new Float32Array(totalSamples);
  const right = new Float32Array(totalSamples);

  // Unique tempo & harmonic transpose per episode seed so every video's soundtrack is genuinely fresh!
  const bpmOffset = Math.round((rng() - 0.5) * 14);
  const bpm = Math.max(76, cfg.bpm + bpmOffset);
  const transposeRatio = [0.9438, 1.0, 1.0594, 1.1224][Math.floor(rng() * 4)];

  const beatDur = 60 / bpm;
  const eighthDur = beatDur / 2;
  const totalEighths = Math.ceil(durationSeconds / eighthDur);

  // Generate unique 16-step melody motif + chord rotation for this episode's seed
  const melodyPattern = Array.from({ length: 16 }, (_, idx) =>
    idx % 4 === 0 ? Math.floor(rng() * 4) : Math.floor(rng() * cfg.scale.length)
  );
  const chordOrder = [0, 1, 2, 3].sort(() => rng() - 0.5);

  // 1. Warm Stereo Pad Chords (per bar = 8 eighths)
  const barDur = beatDur * 4;
  const totalBars = Math.ceil(durationSeconds / barDur);
  for (let bar = 0; bar < totalBars; bar++) {
    const chord = cfg.chords[chordOrder[bar % chordOrder.length]];
    const barStart = Math.floor(bar * barDur * SAMPLE_RATE);
    const barSamples = Math.floor(barDur * SAMPLE_RATE);
    for (let i = 0; i < barSamples; i++) {
      const idx = barStart + i;
      if (idx >= totalSamples) break;
      const t = i / SAMPLE_RATE;
      const env = Math.min(1, t / 0.18) * Math.min(1, (barDur - t) / 0.25);
      let sumL = 0;
      let sumR = 0;
      chord.forEach((rawF, cIdx) => {
        const f = rawF * transposeRatio;
        const v1 = Math.sin(2 * Math.PI * f * t);
        const v2 = Math.sin(2 * Math.PI * (f * 1.003) * t);
        sumL += (v1 * 0.7 + v2 * 0.3) * (cIdx === 0 ? 0.045 : 0.028);
        sumR += (v1 * 0.3 + v2 * 0.7) * (cIdx === 0 ? 0.045 : 0.028);
      });
      left[idx] += sumL * env;
      right[idx] += sumR * env;
    }
  }

  // 2. Melodic Pluck / Marimba / Synth Lead + Warm Sub Bass
  const syncopationGate = rng() > 0.5 ? 5 : 7;
  for (let step = 0; step < totalEighths; step++) {
    const stepStart = Math.floor(step * eighthDur * SAMPLE_RATE);
    const barIdx = Math.floor(step / 8);
    const inBar = step % 8;

    // Gentle bass pulse on beat 1 and beat 3
    if (inBar === 0 || inBar === 4) {
      const bassFreq = cfg.chords[chordOrder[barIdx % chordOrder.length]][0] * 0.5 * transposeRatio;
      const bassLen = Math.floor(beatDur * 0.9 * SAMPLE_RATE);
      for (let i = 0; i < bassLen; i++) {
        const idx = stepStart + i;
        if (idx >= totalSamples) break;
        const t = i / SAMPLE_RATE;
        const env = Math.min(1, t * 50) * Math.exp(-t * 4.5);
        const b = Math.sin(2 * Math.PI * bassFreq * t) * env * 0.11;
        left[idx] += b;
        right[idx] += b;
      }
    }

    // Melodic note on selected playful steps (leave breathing room so it doesn't clutter speech)
    const shouldPlayNote = step % 2 === 0 || (step % 16 === syncopationGate) || (step % 16 === 15);
    if (shouldPlayNote) {
      const phraseShift = (Math.floor(barIdx / 4) % 3);
      const noteIdx = (melodyPattern[step % melodyPattern.length] + phraseShift) % cfg.scale.length;
      const freq = cfg.scale[noteIdx] * transposeRatio;
      const noteLen = Math.floor(eighthDur * 1.65 * SAMPLE_RATE);
      const panL = step % 2 === 0 ? 0.85 : 0.6;
      const panR = step % 2 === 0 ? 0.6 : 0.85;

      for (let i = 0; i < noteLen; i++) {
        const idx = stepStart + i;
        if (idx >= totalSamples) break;
        const t = i / SAMPLE_RATE;
        const decay = cfg.timbre === 'marimba' ? 11.5 : cfg.timbre === 'pluck' ? 14 : 7.5;
        const env = Math.min(1, t * 140) * Math.exp(-t * decay);
        const osc =
          Math.sin(2 * Math.PI * freq * t) +
          (cfg.timbre === 'synth' ? 0.25 * Math.sin(4 * Math.PI * freq * t) : 0.14 * Math.sin(6 * Math.PI * freq * t));
        const val = osc * env * 0.085;
        left[idx] += val * panL;
        right[idx] += val * panR;
      }
    }
  }

  // 3. Inject Cartoon Comedy SFX Cues on Scene Transitions & Mid-Scene Gags!
  const midSceneGags = ['pop', 'boing', 'giggle', 'slide-whistle', 'honk'];
  sceneCues.forEach((cue, idx) => {
    addSfxCue(left, right, cue.startSec, cue.sfxCue);
    // Add playful mid-scene comedy pop/boing/giggle so kids stay giggling!
    if (idx > 0 && cue.startSec + 9 < durationSeconds - 4) {
      addSfxCue(left, right, cue.startSec + 8.5, midSceneGags[(idx + Math.floor(rng() * 5)) % midSceneGags.length]);
    }
  });

  // 4. Smooth Intro Fade-In (1.5s) and Outro Fade-Out (2.5s) + Soft Limiter
  const fadeInSamples = Math.floor(1.5 * SAMPLE_RATE);
  const fadeOutSamples = Math.floor(2.5 * SAMPLE_RATE);
  for (let i = 0; i < totalSamples; i++) {
    let gain = 1;
    if (i < fadeInSamples) gain *= i / fadeInSamples;
    if (i > totalSamples - fadeOutSamples) gain *= Math.max(0, (totalSamples - i) / fadeOutSamples);
    left[i] = Math.tanh(left[i] * gain);
    right[i] = Math.tanh(right[i] * gain);
  }

  writeWavFile(outputPath, left, right, SAMPLE_RATE);
  return outputPath;
}
