// Offline procedural Web Audio API sound synthesizer for Suncrest Hop.

const PENTATONIC = [261.63, 293.66, 329.63, 392.0, 440.0, 523.25, 587.33, 659.25, 783.99];

export class SoundEngine {
  private ctx: AudioContext | null = null;
  private muted = false;

  setMuted(muted: boolean) {
    this.muted = muted;
  }

  isMuted(): boolean {
    return this.muted;
  }

  unlock() {
    if (typeof window === 'undefined') return;
    if (!this.ctx) {
      const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (AudioCtx) {
        this.ctx = new AudioCtx();
      }
    }
    if (this.ctx && this.ctx.state === 'suspended') {
      void this.ctx.resume().catch(() => {});
    }
  }

  private tone(
    freq: number,
    endFreq: number,
    duration: number,
    type: OscillatorType,
    volume: number,
    delay = 0
  ) {
    if (this.muted || !this.ctx || this.ctx.state !== 'running') return;
    const now = this.ctx.currentTime + delay;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, now);
    if (endFreq !== freq) {
      osc.frequency.exponentialRampToValueAtTime(Math.max(20, endFreq), now + duration);
    }
    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(volume, now + 0.012);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);
    osc.connect(gain);
    gain.connect(this.ctx.destination);
    osc.start(now);
    osc.stop(now + duration + 0.02);
  }

  private noiseBurst(duration: number, cutoff: number, volume: number) {
    if (this.muted || !this.ctx || this.ctx.state !== 'running') return;
    const sampleCount = Math.floor(this.ctx.sampleRate * duration);
    const buffer = this.ctx.createBuffer(1, sampleCount, this.ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < sampleCount; i++) {
      data[i] = (Math.random() * 2 - 1) * (1 - i / sampleCount);
    }
    const source = this.ctx.createBufferSource();
    source.buffer = buffer;
    const filter = this.ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.setValueAtTime(cutoff, this.ctx.currentTime);
    filter.Q.value = 1.6;
    const gain = this.ctx.createGain();
    gain.gain.setValueAtTime(volume, this.ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.0001, this.ctx.currentTime + duration);
    source.connect(filter);
    filter.connect(gain);
    gain.connect(this.ctx.destination);
    source.start();
  }

  bounce(combo = 0) {
    const base = PENTATONIC[Math.min(PENTATONIC.length - 1, combo % 5)];
    this.tone(base * 0.9, base * 1.35, 0.13, 'triangle', 0.11);
  }

  fragile() {
    this.tone(240, 145, 0.11, 'triangle', 0.09);
    this.noiseBurst(0.09, 1400, 0.06);
  }

  spring() {
    this.tone(280, 690, 0.24, 'sine', 0.14);
    this.tone(420, 880, 0.2, 'triangle', 0.07, 0.03);
  }

  boost() {
    this.noiseBurst(0.32, 950, 0.11);
    this.tone(320, 980, 0.34, 'sine', 0.1);
    this.tone(640, 1180, 0.28, 'triangle', 0.06, 0.06);
  }

  dash() {
    this.noiseBurst(0.18, 1250, 0.09);
    this.tone(380, 760, 0.15, 'triangle', 0.09);
  }

  shard(streak = 0) {
    const note = PENTATONIC[Math.min(PENTATONIC.length - 1, 3 + (streak % 5))];
    this.tone(note, note * 1.5, 0.14, 'sine', 0.09);
    this.tone(note * 2, note * 2, 0.12, 'triangle', 0.04, 0.025);
  }

  ring(combo = 1) {
    const root = PENTATONIC[Math.min(4, combo - 1)];
    this.tone(root, root, 0.22, 'sine', 0.11, 0);
    this.tone(root * 1.25, root * 1.25, 0.22, 'sine', 0.09, 0.045);
    this.tone(root * 1.5, root * 1.5, 0.3, 'triangle', 0.08, 0.09);
  }

  stomp() {
    this.tone(190, 520, 0.18, 'triangle', 0.13);
    this.noiseBurst(0.08, 600, 0.08);
  }

  milestone() {
    this.tone(523.25, 523.25, 0.25, 'sine', 0.09, 0);
    this.tone(659.25, 659.25, 0.28, 'sine', 0.09, 0.07);
    this.tone(783.99, 783.99, 0.36, 'triangle', 0.08, 0.14);
  }

  powerUp() {
    this.tone(440, 587.33, 0.12, 'sine', 0.1, 0);
    this.tone(659.25, 880, 0.18, 'triangle', 0.08, 0.06);
  }

  shieldBreak() {
    this.noiseBurst(0.22, 2200, 0.1);
    this.tone(640, 220, 0.28, 'triangle', 0.12);
  }

  revive() {
    this.tone(293.66, 440, 0.18, 'sine', 0.11, 0);
    this.tone(440, 587.33, 0.22, 'sine', 0.11, 0.08);
    this.tone(587.33, 880, 0.3, 'triangle', 0.1, 0.16);
  }

  gameOver() {
    this.tone(392, 311, 0.22, 'triangle', 0.09, 0);
    this.tone(311, 220, 0.34, 'sine', 0.09, 0.16);
  }

  click() {
    this.tone(520, 620, 0.06, 'sine', 0.05);
  }
}
