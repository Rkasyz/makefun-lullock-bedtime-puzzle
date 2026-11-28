// Sound only: a soft two-tone hum that starts on the player's first gesture
// and quiets as the night dims, plus a gentle chime when a shard settles. The
// hum is two detuned sine waves through a low-pass filter — no audio files,
// nothing loaded over the network. Everything is guarded: a browser with no
// audio simply plays silent.

export function createAudio() {
  let context = null;
  let padGain = null;
  let started = false;

  function ensure() {
    if (started) return true;
    try {
      const Ctor = window.AudioContext || window.webkitAudioContext;
      if (!Ctor) return false;
      context = new Ctor();
      const filter = context.createBiquadFilter();
      filter.type = 'lowpass';
      filter.frequency.value = 420;
      padGain = context.createGain();
      padGain.gain.value = 0;
      filter.connect(padGain);
      padGain.connect(context.destination);
      for (const [frequency, level] of [[110, 0.5], [164.81, 0.3], [220, 0.14]]) {
        const voice = context.createOscillator();
        voice.type = 'sine';
        voice.frequency.value = frequency;
        const voiceGain = context.createGain();
        voiceGain.gain.value = level;
        voice.connect(voiceGain);
        voiceGain.connect(filter);
        voice.start();
      }
      started = true;
      return true;
    } catch {
      return false;
    }
  }

  return {
    /** Begin the hum after a gesture; harmless to call before any gesture. */
    start() {
      if (!ensure() || !context) return;
      try {
        if (context.state === 'suspended') void context.resume();
      } catch {
        // Audio stays off; the game plays on in silence.
      }
    },
    /** Ease the hum toward `level` (0 to 1 of its opening loudness). */
    setHush(level) {
      if (!started || !context || !padGain) return;
      try {
        padGain.gain.setTargetAtTime(level, context.currentTime, 0.8);
      } catch {
        // Keep playing at the old level.
      }
    },
    /** One soft chime: a high sine that falls away slowly. */
    chime() {
      if (!ensure() || !context) return;
      try {
        const voice = context.createOscillator();
        voice.type = 'sine';
        voice.frequency.value = 659.25;
        const gain = context.createGain();
        const now = context.currentTime;
        gain.gain.setValueAtTime(0.0001, now);
        gain.gain.exponentialRampToValueAtTime(0.16, now + 0.03);
        gain.gain.exponentialRampToValueAtTime(0.0001, now + 2.4);
        voice.connect(gain);
        gain.connect(context.destination);
        voice.start(now);
        voice.stop(now + 2.5);
      } catch {
        // A missed chime changes nothing.
      }
    },
  };
}
