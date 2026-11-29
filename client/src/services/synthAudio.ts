/**
 * Web Audio API synthesizer for resilient, zero-failure audio playback.
 * Automatically generates ambient, lofi, or electronic chord progressions
 * if remote audio fails to load or for offline testing.
 */

class SynthAudioEngine {
  private ctx: AudioContext | null = null;
  private isPlaying = false;
  private intervalId: number | null = null;
  private masterGain: GainNode | null = null;
  private currentStep = 0;
  private tempo = 75; // BPM

  private getAudioContext(): AudioContext {
    if (!this.ctx) {
      const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      this.ctx = new AudioCtx();
    }
    if (this.ctx.state === 'suspended') {
      this.ctx.resume();
    }
    return this.ctx;
  }

  public start(mood: string = 'Dreamy', volume: number = 0.5) {
    if (this.isPlaying) return;
    this.isPlaying = true;
    const ctx = this.getAudioContext();

    this.masterGain = ctx.createGain();
    this.masterGain.gain.setValueAtTime(Math.max(0.01, Math.min(1, volume * 0.3)), ctx.currentTime);
    this.masterGain.connect(ctx.destination);

    // Chords based on mood
    const scales: Record<string, number[][]> = {
      Dreamy: [[261.63, 329.63, 392.0, 523.25], [220.0, 261.63, 329.63, 440.0], [174.61, 220.0, 261.63, 349.23], [196.0, 246.94, 293.66, 392.0]], // C - Am - F - G
      Energetic: [[220.0, 261.63, 329.63], [246.94, 293.66, 369.99], [261.63, 329.63, 392.0], [293.66, 349.23, 440.0]],
      Calm: [[220.0, 277.18, 329.63, 415.3], [174.61, 220.0, 261.63, 329.63], [196.0, 246.94, 293.66, 369.99]],
      Melancholic: [[220.0, 261.63, 329.63], [196.0, 246.94, 293.66], [174.61, 220.0, 261.63], [164.81, 207.65, 246.94]],
      Focused: [[261.63, 311.13, 392.0, 466.16], [220.0, 261.63, 329.63, 392.0], [174.61, 207.65, 261.63, 311.13]],
      Atmospheric: [[130.81, 196.0, 261.63, 392.0], [146.83, 220.0, 293.66, 440.0], [164.81, 246.94, 329.63, 493.88]],
    };

    const chordProgression = scales[mood] || scales.Dreamy;

    const stepDurationMs = (60 / this.tempo) * 1000 * 2;

    const playChord = () => {
      if (!this.isPlaying || !this.ctx || !this.masterGain) return;
      const now = this.ctx.currentTime;
      const chord = chordProgression[this.currentStep % chordProgression.length];
      this.currentStep++;

      chord.forEach((freq, idx) => {
        if (!this.ctx || !this.masterGain) return;
        const osc = this.ctx.createOscillator();
        const noteGain = this.ctx.createGain();

        // Warm triangle + sine wave combination
        osc.type = idx % 2 === 0 ? 'sine' : 'triangle';
        osc.frequency.setValueAtTime(freq, now);

        // Soft envelope: attack, sustain, decay
        noteGain.gain.setValueAtTime(0, now);
        noteGain.gain.linearRampToValueAtTime(0.12 / chord.length, now + 0.6);
        noteGain.gain.exponentialRampToValueAtTime(0.0001, now + (stepDurationMs / 1000) * 0.95);

        osc.connect(noteGain);
        noteGain.connect(this.masterGain);

        osc.start(now);
        osc.stop(now + (stepDurationMs / 1000));
      });
    };

    playChord();
    this.intervalId = window.setInterval(playChord, stepDurationMs);
  }

  public setVolume(volume: number) {
    if (this.masterGain && this.ctx) {
      this.masterGain.gain.setValueAtTime(Math.max(0, Math.min(1, volume * 0.3)), this.ctx.currentTime);
    }
  }

  public stop() {
    this.isPlaying = false;
    if (this.intervalId !== null) {
      clearInterval(this.intervalId);
      this.intervalId = null;
    }
  }
}

export const synthEngine = new SynthAudioEngine();
