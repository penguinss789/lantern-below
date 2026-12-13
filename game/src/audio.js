// WebAudio synthesized sound: no files, no network. Water lapping under
// everything, a whoosh and splash for the cast, a soft blip for a nibble, an
// alarm for the bite, reel clicks and line creak in the fight, and a small
// arpeggio when a catch lands with its weight.
export function makeAudio() {
  let ctx = null;
  let master = null;
  let muted = false;
  let ambientStarted = false;

  function ensure() {
    if (ctx) { if (ctx.state === 'suspended') ctx.resume(); return true; }
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return false;
    ctx = new AC();
    master = ctx.createGain();
    master.gain.value = muted ? 0 : 0.5;
    master.connect(ctx.destination);
    startAmbient();
    return true;
  }
  function noiseBuffer(seconds) {
    const buffer = ctx.createBuffer(1, ctx.sampleRate * seconds, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1;
    return buffer;
  }
  function startAmbient() {
    if (ambientStarted) return;
    ambientStarted = true;
    const src = ctx.createBufferSource();
    src.buffer = noiseBuffer(3);
    src.loop = true;
    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = 420;
    const gain = ctx.createGain();
    gain.gain.value = 0.045;
    const lfo = ctx.createOscillator();
    lfo.frequency.value = 0.14;
    const lfoGain = ctx.createGain();
    lfoGain.gain.value = 0.025;
    lfo.connect(lfoGain).connect(gain.gain);
    src.connect(filter).connect(gain).connect(master);
    src.start();
    lfo.start();
  }
  function tone(freq, dur, { type = 'sine', vol = 0.2, slide = 0, delay = 0 } = {}) {
    if (!ensure()) return;
    const t0 = ctx.currentTime + delay;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, t0);
    if (slide) osc.frequency.exponentialRampToValueAtTime(Math.max(30, freq + slide), t0 + dur);
    gain.gain.setValueAtTime(0, t0);
    gain.gain.linearRampToValueAtTime(vol, t0 + 0.015);
    gain.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    osc.connect(gain).connect(master);
    osc.start(t0);
    osc.stop(t0 + dur + 0.05);
  }
  function noise(dur, { freq = 900, vol = 0.2, delay = 0, q = 0.8 } = {}) {
    if (!ensure()) return;
    const t0 = ctx.currentTime + delay;
    const src = ctx.createBufferSource();
    src.buffer = noiseBuffer(dur + 0.1);
    const filter = ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.value = freq;
    filter.Q.value = q;
    const gain = ctx.createGain();
    gain.gain.setValueAtTime(vol, t0);
    gain.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    src.connect(filter).connect(gain).connect(master);
    src.start(t0);
    src.stop(t0 + dur + 0.05);
  }

  return {
    unlock: ensure,
    get muted() { return muted; },
    toggleMute() {
      muted = !muted;
      if (master) master.gain.value = muted ? 0 : 0.5;
      return muted;
    },
    cast() { noise(0.32, { freq: 1400, vol: 0.12 }); },
    splash(big = false) {
      noise(big ? 0.5 : 0.3, { freq: big ? 650 : 900, vol: big ? 0.3 : 0.18 });
      tone(big ? 180 : 260, 0.22, { vol: 0.1, slide: -120 });
    },
    nibble() { tone(620, 0.09, { vol: 0.08 }); },
    bite() {
      tone(880, 0.14, { type: 'triangle', vol: 0.22 });
      tone(1174, 0.2, { type: 'triangle', vol: 0.22, delay: 0.09 });
    },
    hook() { noise(0.18, { freq: 500, vol: 0.25 }); tone(220, 0.16, { vol: 0.14, slide: 160 }); },
    spook() { noise(0.4, { freq: 700, vol: 0.16 }); tone(340, 0.3, { vol: 0.08, slide: -180 }); },
    reelClick() { noise(0.03, { freq: 2600, vol: 0.05, q: 4 }); },
    creak(tension) { tone(90 + tension * 1.6, 0.12, { type: 'sawtooth', vol: 0.035 }); },
    snap() {
      noise(0.12, { freq: 3200, vol: 0.3, q: 2 });
      tone(1400, 0.35, { vol: 0.12, slide: -1200 });
    },
    caught(rarity = 1) {
      const base = [523, 587, 659, 784, 880];
      const notes = rarity >= 4 ? [...base, 1046, 1318] : base.slice(0, 3 + rarity);
      notes.forEach((f, i) => tone(f, 0.34, { type: 'triangle', vol: 0.16, delay: i * 0.09 }));
      noise(0.45, { freq: 800, vol: 0.14, delay: 0.05 });
    },
    coin() { tone(1320, 0.1, { type: 'square', vol: 0.05 }); tone(1760, 0.16, { type: 'square', vol: 0.05, delay: 0.06 }); },
    buy() { tone(784, 0.14, { type: 'triangle', vol: 0.16 }); tone(1046, 0.22, { type: 'triangle', vol: 0.16, delay: 0.08 }); },
    denied() { tone(196, 0.2, { type: 'square', vol: 0.07 }); },
    settle() { [392, 523, 659, 784].forEach((f, i) => tone(f, 0.5, { type: 'triangle', vol: 0.14, delay: i * 0.16 })); },
  };
}
