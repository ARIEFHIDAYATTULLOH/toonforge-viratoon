import { MusicMood } from '../types';

const SCALES: Record<MusicMood, number[]> = {
  'whimsical-marimba': [261.63, 293.66, 329.63, 392.0, 440.0, 523.25],
  'lofi-cartoon': [220.0, 261.63, 293.66, 329.63, 392.0, 440.0],
  'cosmic-wonder': [293.66, 329.63, 369.99, 440.0, 493.88, 587.33],
  'retro-swing': [261.63, 293.66, 311.13, 329.63, 392.0, 440.0],
  'cozy-adventure': [246.94, 293.66, 329.63, 392.0, 440.0, 587.33]
};

export class LivePreviewAudio {
  private ctx: AudioContext | null = null;
  private timer: number | null = null;
  private step = 0;
  private lastSpokenSceneId: string | null = null;

  startMusic(mood: MusicMood, enabled: boolean) {
    this.stopMusic();
    if (!enabled) return;
    try {
      const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (!this.ctx) this.ctx = new AudioCtx();
      if (this.ctx.state === 'suspended') this.ctx.resume();

      const scale = SCALES[mood] || SCALES['whimsical-marimba'];
      const pattern = [0, 2, 4, 2, 5, 3, 2, 1];
      this.step = 0;

      const playTick = () => {
        if (!this.ctx) return;
        const now = this.ctx.currentTime;
        const freq = scale[pattern[this.step % pattern.length]];
        const osc = this.ctx.createOscillator();
        const gain = this.ctx.createGain();
        osc.type = mood === 'cosmic-wonder' ? 'triangle' : 'sine';
        osc.frequency.setValueAtTime(freq, now);
        gain.gain.setValueAtTime(0.001, now);
        gain.gain.linearRampToValueAtTime(0.045, now + 0.02);
        gain.gain.exponentialRampToValueAtTime(0.0008, now + 0.38);
        osc.connect(gain);
        gain.connect(this.ctx.destination);
        osc.start(now);
        osc.stop(now + 0.4);
        this.step++;
      };

      playTick();
      this.timer = window.setInterval(playTick, 440);
    } catch {
      // Ignore autoplay blocks gracefully
    }
  }

  stopMusic() {
    if (this.timer !== null) {
      clearInterval(this.timer);
      this.timer = null;
    }
  }

  speakSceneIfChanged(sceneId: string, text: string, enabled: boolean) {
    if (!enabled || !('speechSynthesis' in window)) return;
    if (this.lastSpokenSceneId === sceneId) return;
    this.lastSpokenSceneId = sceneId;
    window.speechSynthesis.cancel();
    if (!text.trim()) return;
    const utter = new SpeechSynthesisUtterance(text);
    utter.lang = 'en-US';
    utter.rate = 0.98;
    utter.pitch = 1.05; // Natural warm storytelling voice without robotic pitch distortion!
    const voices = window.speechSynthesis.getVoices();
    const eng =
      voices.find((v) => /zira|aria|ana|samantha|google us english/i.test(v.name)) ||
      voices.find((v) => v.lang.startsWith('en-US') || v.lang.startsWith('en-GB'));
    if (eng) utter.voice = eng;
    window.speechSynthesis.speak(utter);
  }

  stopAll() {
    this.stopMusic();
    this.lastSpokenSceneId = null;
    if ('speechSynthesis' in window) {
      window.speechSynthesis.cancel();
    }
  }
}
