// Sound, synthesized live with WebAudio: no audio files, nothing to download.
// Every effect is a tiny oscillator/noise burst so the game stays silent until the player
// first interacts (browsers require a gesture before sound), then stays in the game only.

export function createAudio() {
  let ctx = null;
  let master = null;
  let muted = false;

  function ensure() {
    if (ctx) return ctx;
    try {
      const AC = window.AudioContext ?? window.webkitAudioContext;
      if (!AC) return null;
      ctx = new AC();
      master = ctx.createGain();
      master.gain.value = 0.32;
      master.connect(ctx.destination);
    } catch {
      return null;
    }
    return ctx;
  }

  /** Call from any user gesture so later sounds are allowed to play. */
  function unlock() {
    const c = ensure();
    if (c && c.state === 'suspended') c.resume().catch(() => {});
  }

  function tone(freq, dur, type, vol, slideTo) {
    const c = ensure();
    if (!c || muted) return;
    const t = c.currentTime;
    const osc = c.createOscillator();
    const gain = c.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, t);
    if (slideTo) osc.frequency.exponentialRampToValueAtTime(Math.max(20, slideTo), t + dur);
    gain.gain.setValueAtTime(vol, t);
    gain.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    osc.connect(gain);
    gain.connect(master);
    osc.start(t);
    osc.stop(t + dur + 0.02);
  }

  function noise(dur, vol, filterFreq) {
    const c = ensure();
    if (!c || muted) return;
    const t = c.currentTime;
    const len = Math.max(1, Math.floor(c.sampleRate * dur));
    const buffer = c.createBuffer(1, len, c.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < len; i += 1) data[i] = (Math.random() * 2 - 1) * (1 - i / len);
    const src = c.createBufferSource();
    src.buffer = buffer;
    const filter = c.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = filterFreq;
    const gain = c.createGain();
    gain.gain.setValueAtTime(vol, t);
    gain.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    src.connect(filter);
    filter.connect(gain);
    gain.connect(master);
    src.start(t);
  }

  const sfx = {
    jab() { noise(0.08, 0.5, 1800); tone(190, 0.07, 'square', 0.16, 90); },
    kick() { noise(0.12, 0.6, 1200); tone(130, 0.12, 'square', 0.22, 55); },
    blast() { noise(0.22, 0.4, 3200); tone(520, 0.22, 'sawtooth', 0.12, 180); },
    special() { noise(0.3, 0.6, 900); tone(90, 0.3, 'sawtooth', 0.3, 45); tone(660, 0.18, 'triangle', 0.14, 990); },
    hit() { noise(0.1, 0.7, 2400); tone(240, 0.1, 'triangle', 0.28, 110); },
    block() { tone(420, 0.06, 'square', 0.14, 320); noise(0.05, 0.25, 4000); },
    jump() { tone(280, 0.14, 'sine', 0.12, 520); },
    ko() {
      tone(392, 0.5, 'triangle', 0.3);
      tone(523, 0.5, 'triangle', 0.3);
      tone(659, 0.9, 'triangle', 0.32);
      noise(0.5, 0.3, 700);
    },
    bell() { tone(880, 0.7, 'sine', 0.25); tone(1320, 0.5, 'sine', 0.12); },
    round() { tone(660, 0.16, 'square', 0.18); tone(880, 0.3, 'square', 0.18); },
    select() { tone(520, 0.08, 'triangle', 0.2, 780); },
  };

  return {
    unlock,
    play(name) { if (sfx[name]) sfx[name](); },
    toggleMute() { muted = !muted; return muted; },
    isMuted() { return muted; },
  };
}
