export function createAudio() {
  let context;
  let muted = false;

  function unlock() {
    if (muted || !window.AudioContext) return;
    context ??= new AudioContext();
    if (context.state === 'suspended') context.resume().catch(() => {});
  }

  function tone(from, to, length, volume, type = 'sine', delay = 0) {
    if (muted || context?.state !== 'running') return;
    const at = context.currentTime + delay;
    const voice = context.createOscillator();
    const gain = context.createGain();
    voice.type = type;
    voice.frequency.setValueAtTime(from, at);
    voice.frequency.exponentialRampToValueAtTime(to, at + length);
    gain.gain.setValueAtTime(0.001, at);
    gain.gain.linearRampToValueAtTime(volume, at + 0.012);
    gain.gain.exponentialRampToValueAtTime(0.001, at + length);
    voice.connect(gain).connect(context.destination);
    voice.start(at);
    voice.stop(at + length);
  }

  return {
    unlock,
    get muted() { return muted; },
    toggle() {
      muted = !muted;
      unlock();
      tone(380, 580, 0.13, 0.1);
    },
    play(event, chain) {
      if (event === 'cell') {
        const note = 320 * 2 ** ((chain - 1) / 6);
        tone(note, note * 1.5, 0.18, 0.16, 'triangle');
        tone(note * 2, note * 2.01, 0.21, 0.075, 'sine', 0.06);
      } else if (event === 'hit') {
        tone(142, 32, 0.40, 0.18, 'sawtooth');
        tone(70, 27, 0.47, 0.16);
      } else if (event === 'wave') {
        [262, 330, 392].forEach((note, index) => tone(note, note, 0.21, 0.12, 'triangle', 0.09 * index));
      } else {
        tone(320, 470, 0.11, 0.075, 'triangle');
      }
    },
  };
}
