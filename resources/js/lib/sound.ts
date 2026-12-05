let context: AudioContext | undefined;

/**
 * A short two-tone chime, synthesized (no audio file to ship). Browsers only play sound
 * after the user has interacted with the page once; before that this does nothing.
 */
export function playChime(): void {
  try {
    context ??= new AudioContext();
    if (context.state === "suspended") void context.resume();

    const start = context.currentTime;
    [880, 1320].forEach((frequency, index) => {
      const oscillator = context!.createOscillator();
      const gain = context!.createGain();
      const at = start + index * 0.18;
      oscillator.type = "sine";
      oscillator.frequency.value = frequency;
      gain.gain.setValueAtTime(0.0001, at);
      gain.gain.exponentialRampToValueAtTime(0.3, at + 0.02);
      gain.gain.exponentialRampToValueAtTime(0.0001, at + 0.35);
      oscillator.connect(gain).connect(context!.destination);
      oscillator.start(at);
      oscillator.stop(at + 0.4);
    });
  } catch {
    // No Web Audio: the toast still shows.
  }
}
