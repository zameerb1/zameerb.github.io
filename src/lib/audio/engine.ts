"use client";

/**
 * Ambient audio engine — everything is synthesized live in Web Audio, so
 * there are no loop files and therefore no loop seams, ever. Four layers,
 * each with its own gain:
 *
 *   hum  — brown noise low-passed into a soft room murmur
 *   rain — shaped noise with a slow wander, like rain on a window
 *   fire — filtered ember bed + randomly scheduled crackles
 *   lofi — a slow generative chord pad with gentle vinyl dust
 *
 * The context is only created on a user gesture (audio is opt-in).
 */

export type LayerId = "hum" | "rain" | "fire" | "lofi";

export const LAYERS: { id: LayerId; label: string }[] = [
  { id: "hum", label: "Café murmur" },
  { id: "rain", label: "Rain on the window" },
  { id: "fire", label: "Fireplace" },
  { id: "lofi", label: "Lo-fi pad" },
];

/** Per-layer ceiling so 100% on a slider stays pleasant, never loud. */
const LAYER_CEILING: Record<LayerId, number> = {
  hum: 0.5,
  rain: 0.4,
  fire: 0.55,
  lofi: 0.5,
};

// A drifting four-chord loop in F — warm, unresolved, easy to ignore.
const CHORDS: number[][] = [
  [174.61, 220.0, 261.63, 329.63], // Fmaj7
  [220.0, 261.63, 329.63, 392.0], // Am7
  [146.83, 220.0, 261.63, 349.23], // Dm7
  [116.54, 174.61, 233.08, 293.66], // Bbmaj7
];
const CHORD_SECONDS = 9;

/** Noise buffer with the loop seam crossfaded away inside the buffer. */
function seamlessNoiseBuffer(
  ctx: AudioContext,
  seconds: number,
  color: "white" | "pink" | "brown",
): AudioBuffer {
  const rate = ctx.sampleRate;
  const length = Math.floor(seconds * rate);
  const buffer = ctx.createBuffer(1, length, rate);
  const data = buffer.getChannelData(0);

  let b0 = 0;
  let b1 = 0;
  let b2 = 0;
  let last = 0;
  for (let i = 0; i < length; i++) {
    const white = Math.random() * 2 - 1;
    if (color === "white") {
      data[i] = white;
    } else if (color === "pink") {
      b0 = 0.99765 * b0 + white * 0.099046;
      b1 = 0.963 * b1 + white * 0.2965164;
      b2 = 0.57 * b2 + white * 1.0526913;
      data[i] = (b0 + b1 + b2 + white * 0.1848) * 0.18;
    } else {
      last = (last + 0.02 * white) / 1.02;
      data[i] = last * 3.5;
    }
  }

  // Bake a 60ms equal-power crossfade of the tail into the head.
  const fade = Math.floor(0.06 * rate);
  for (let i = 0; i < fade; i++) {
    const t = i / fade;
    const head = data[i]!;
    const tail = data[length - fade + i]!;
    data[i] = head * Math.sqrt(t) + tail * Math.sqrt(1 - t);
  }
  return buffer;
}

type Layer = {
  gain: GainNode;
  /** Cleanup for schedulers/oscillators owned by the layer. */
  dispose: () => void;
};

export class AmbientEngine {
  private ctx: AudioContext | null = null;
  private layers = new Map<LayerId, Layer>();

  get running(): boolean {
    return this.ctx !== null && this.ctx.state === "running";
  }

  /** Must be called from a user gesture. */
  async start(volumes: Record<LayerId, number>): Promise<void> {
    if (this.ctx) {
      await this.ctx.resume();
      return;
    }
    const ctx = new AudioContext();
    this.ctx = ctx;

    this.layers.set("hum", this.buildHum(ctx));
    this.layers.set("rain", this.buildRain(ctx));
    this.layers.set("fire", this.buildFire(ctx));
    this.layers.set("lofi", this.buildLofi(ctx));

    for (const [id, volume] of Object.entries(volumes)) {
      this.setVolume(id as LayerId, volume, true);
    }
    await ctx.resume();
  }

  async stop(): Promise<void> {
    if (!this.ctx) return;
    await this.ctx.suspend();
  }

  setVolume(id: LayerId, volume: number, immediate = false): void {
    const layer = this.layers.get(id);
    if (!layer || !this.ctx) return;
    const target = Math.min(1, Math.max(0, volume)) * LAYER_CEILING[id];
    if (immediate) {
      layer.gain.gain.value = target;
    } else {
      layer.gain.gain.setTargetAtTime(target, this.ctx.currentTime, 0.12);
    }
  }

  dispose(): void {
    for (const layer of this.layers.values()) layer.dispose();
    this.layers.clear();
    void this.ctx?.close();
    this.ctx = null;
  }

  private makeGain(ctx: AudioContext): GainNode {
    const gain = ctx.createGain();
    gain.gain.value = 0;
    gain.connect(ctx.destination);
    return gain;
  }

  private buildHum(ctx: AudioContext): Layer {
    const gain = this.makeGain(ctx);

    const src = ctx.createBufferSource();
    src.buffer = seamlessNoiseBuffer(ctx, 4, "brown");
    src.loop = true;

    const lowpass = ctx.createBiquadFilter();
    lowpass.type = "lowpass";
    lowpass.frequency.value = 260;

    // very slow swell, like a room that breathes
    const swell = ctx.createGain();
    swell.gain.value = 0.85;
    const lfo = ctx.createOscillator();
    lfo.frequency.value = 0.05;
    const lfoGain = ctx.createGain();
    lfoGain.gain.value = 0.12;
    lfo.connect(lfoGain).connect(swell.gain);

    src.connect(lowpass).connect(swell).connect(gain);
    src.start();
    lfo.start();

    return {
      gain,
      dispose: () => {
        src.stop();
        lfo.stop();
      },
    };
  }

  private buildRain(ctx: AudioContext): Layer {
    const gain = this.makeGain(ctx);

    const src = ctx.createBufferSource();
    src.buffer = seamlessNoiseBuffer(ctx, 4, "pink");
    src.loop = true;

    const highpass = ctx.createBiquadFilter();
    highpass.type = "highpass";
    highpass.frequency.value = 500;
    const lowpass = ctx.createBiquadFilter();
    lowpass.type = "lowpass";
    lowpass.frequency.value = 5200;

    // shower intensity wanders slowly
    const wander = ctx.createGain();
    wander.gain.value = 0.8;
    const lfo = ctx.createOscillator();
    lfo.frequency.value = 0.023;
    const lfoGain = ctx.createGain();
    lfoGain.gain.value = 0.18;
    lfo.connect(lfoGain).connect(wander.gain);

    src.connect(highpass).connect(lowpass).connect(wander).connect(gain);
    src.start();
    lfo.start();

    return {
      gain,
      dispose: () => {
        src.stop();
        lfo.stop();
      },
    };
  }

  private buildFire(ctx: AudioContext): Layer {
    const gain = this.makeGain(ctx);

    // ember bed
    const bed = ctx.createBufferSource();
    bed.buffer = seamlessNoiseBuffer(ctx, 4, "brown");
    bed.loop = true;
    const bedFilter = ctx.createBiquadFilter();
    bedFilter.type = "lowpass";
    bedFilter.frequency.value = 420;
    const bedGain = ctx.createGain();
    bedGain.gain.value = 0.6;
    bed.connect(bedFilter).connect(bedGain).connect(gain);
    bed.start();

    // crackles: short noise bursts at random intervals
    const crackleBuffer = seamlessNoiseBuffer(ctx, 0.5, "white");
    let stopped = false;
    let timer: ReturnType<typeof setTimeout> | null = null;
    const scheduleCrackle = () => {
      if (stopped) return;
      const now = ctx.currentTime;
      const burst = ctx.createBufferSource();
      burst.buffer = crackleBuffer;
      burst.playbackRate.value = 0.5 + Math.random() * 1.4;

      const bp = ctx.createBiquadFilter();
      bp.type = "bandpass";
      bp.frequency.value = 900 + Math.random() * 2400;
      bp.Q.value = 1.2;

      const env = ctx.createGain();
      env.gain.setValueAtTime(0, now);
      env.gain.linearRampToValueAtTime(0.25 + Math.random() * 0.5, now + 0.004);
      env.gain.exponentialRampToValueAtTime(
        0.001,
        now + 0.05 + Math.random() * 0.09,
      );

      burst.connect(bp).connect(env).connect(gain);
      burst.start(now);
      burst.stop(now + 0.2);

      timer = setTimeout(scheduleCrackle, 60 + Math.random() * 420);
    };
    scheduleCrackle();

    return {
      gain,
      dispose: () => {
        stopped = true;
        if (timer) clearTimeout(timer);
        bed.stop();
      },
    };
  }

  private buildLofi(ctx: AudioContext): Layer {
    const gain = this.makeGain(ctx);

    const padBus = ctx.createGain();
    padBus.gain.value = 0.16;
    const lowpass = ctx.createBiquadFilter();
    lowpass.type = "lowpass";
    lowpass.frequency.value = 950;
    padBus.connect(lowpass).connect(gain);

    // gentle tape wobble shared by all voices
    const wobble = ctx.createOscillator();
    wobble.frequency.value = 0.4;
    const wobbleGain = ctx.createGain();
    wobbleGain.gain.value = 2.5; // cents-ish via detune
    wobble.connect(wobbleGain);
    wobble.start();

    let chordIndex = 0;
    let active: { osc: OscillatorNode; env: GainNode }[] = [];
    let stopped = false;
    let timer: ReturnType<typeof setTimeout> | null = null;

    const playChord = () => {
      if (stopped) return;
      const now = ctx.currentTime;

      // release the previous chord
      for (const voice of active) {
        voice.env.gain.setTargetAtTime(0, now, 1.2);
        voice.osc.stop(now + 6);
      }
      active = [];

      const freqs = CHORDS[chordIndex % CHORDS.length]!;
      chordIndex++;

      for (const freq of freqs) {
        for (const detune of [-4, 4]) {
          const osc = ctx.createOscillator();
          osc.type = "triangle";
          osc.frequency.value = freq;
          osc.detune.value = detune;
          wobbleGain.connect(osc.detune);

          const env = ctx.createGain();
          env.gain.setValueAtTime(0, now);
          env.gain.setTargetAtTime(0.5 / freqs.length, now, 1.6);

          osc.connect(env).connect(padBus);
          osc.start(now);
          active.push({ osc, env });
        }
      }
      timer = setTimeout(playChord, CHORD_SECONDS * 1000);
    };
    playChord();

    // vinyl dust: sparse, quiet ticks
    const dustBuffer = seamlessNoiseBuffer(ctx, 0.2, "white");
    let dustTimer: ReturnType<typeof setTimeout> | null = null;
    const scheduleDust = () => {
      if (stopped) return;
      const now = ctx.currentTime;
      const tick = ctx.createBufferSource();
      tick.buffer = dustBuffer;
      const hp = ctx.createBiquadFilter();
      hp.type = "highpass";
      hp.frequency.value = 2800;
      const env = ctx.createGain();
      env.gain.setValueAtTime(0, now);
      env.gain.linearRampToValueAtTime(
        0.03 + Math.random() * 0.05,
        now + 0.002,
      );
      env.gain.exponentialRampToValueAtTime(0.0005, now + 0.03);
      tick.connect(hp).connect(env).connect(gain);
      tick.start(now);
      tick.stop(now + 0.06);
      dustTimer = setTimeout(scheduleDust, 350 + Math.random() * 1600);
    };
    scheduleDust();

    return {
      gain,
      dispose: () => {
        stopped = true;
        if (timer) clearTimeout(timer);
        if (dustTimer) clearTimeout(dustTimer);
        for (const voice of active) voice.osc.stop();
        wobble.stop();
      },
    };
  }
}

export const ambientEngine = new AmbientEngine();
