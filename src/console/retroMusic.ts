export type MusicPlayer = Readonly<{ start: () => void; stop: () => void; isPlaying: () => boolean }>;

const BPM = 140;
const STEP_S = 60 / BPM / 2;
const LOOKAHEAD_S = 0.12;
const MASTER_VOLUME = 0.07;

// Original 4-bar loop (Am - F - C - G), one entry per eighth note; null = rest.
const LEAD = [
  "A4", "C5", "E5", "C5", "A4", "C5", "E5", "G5",
  "F5", "E5", "C5", "A4", "C5", null, "F4", "A4",
  "G4", "C5", "E5", "G5", "E5", "C5", "D5", "E5",
  "D5", null, "B4", "G4", "D5", "B4", "G4", null,
] as const;
const BASS = ["A2", "F2", "C3", "G2"].flatMap((root) => {
  const octave = root.replace(/\d/, (digit) => String(Number(digit) + 1));
  return [root, octave, root, octave, root, octave, root, octave];
});

const SEMITONES: Readonly<Record<string, number>> = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 };

export function noteFrequency(note: string): number {
  const match = /^([A-G])(\d)$/.exec(note);
  if (match === null) throw new Error(`Invalid note ${note}`);
  const midi = 12 * (Number(match[2]) + 1) + (SEMITONES[match[1]] ?? 0);
  return 440 * 2 ** ((midi - 69) / 12);
}

/** Chiptune loop synthesized with Web Audio (square lead, triangle bass, noise hi-hat); no audio files. */
export function createRetroMusicPlayer(createContext: () => AudioContext): MusicPlayer {
  let context: AudioContext | null = null;
  let master: GainNode | null = null;
  let noise: AudioBuffer | null = null;
  let timer: ReturnType<typeof setInterval> | null = null;
  let step = 0;
  let nextTime = 0;

  const tone = (ctx: AudioContext, out: GainNode, note: string, time: number, type: OscillatorType, volume: number, length: number) => {
    const oscillator = ctx.createOscillator();
    const gain = ctx.createGain();
    oscillator.type = type;
    oscillator.frequency.value = noteFrequency(note);
    gain.gain.setValueAtTime(volume, time);
    gain.gain.exponentialRampToValueAtTime(0.001, time + length);
    oscillator.connect(gain).connect(out);
    oscillator.start(time);
    oscillator.stop(time + length);
  };

  const hat = (ctx: AudioContext, out: GainNode, buffer: AudioBuffer, time: number) => {
    const source = ctx.createBufferSource();
    const gain = ctx.createGain();
    source.buffer = buffer;
    gain.gain.setValueAtTime(0.25, time);
    gain.gain.exponentialRampToValueAtTime(0.001, time + 0.04);
    source.connect(gain).connect(out);
    source.start(time);
  };

  const schedule = () => {
    if (context === null || master === null || noise === null) return;
    while (nextTime < context.currentTime + LOOKAHEAD_S) {
      const lead = LEAD[step];
      if (lead !== null && lead !== undefined) tone(context, master, lead, nextTime, "square", 0.5, STEP_S * 0.9);
      const bass = BASS[step];
      if (bass !== undefined) tone(context, master, bass, nextTime, "triangle", 0.9, STEP_S * 0.95);
      if (step % 2 === 1) hat(context, master, noise, nextTime);
      nextTime += STEP_S;
      step = (step + 1) % LEAD.length;
    }
  };

  return {
    start() {
      if (timer !== null) return;
      if (context === null) {
        context = createContext();
        master = context.createGain();
        master.gain.value = MASTER_VOLUME;
        master.connect(context.destination);
        noise = context.createBuffer(1, Math.floor(context.sampleRate * 0.05), context.sampleRate);
        const data = noise.getChannelData(0);
        let seed = 12345;
        for (let index = 0; index < data.length; index += 1) {
          seed = (seed * 1103515245 + 12345) % 2147483648;
          data[index] = seed / 1073741824 - 1;
        }
      }
      void context.resume();
      step = 0;
      nextTime = context.currentTime + 0.05;
      timer = setInterval(schedule, 25);
      schedule();
    },
    stop() {
      if (timer !== null) clearInterval(timer);
      timer = null;
      void context?.suspend();
    },
    isPlaying: () => timer !== null,
  };
}

type GestureTarget = Readonly<{ addEventListener: (type: string, listener: (event: Event) => void) => void; removeEventListener: (type: string, listener: (event: Event) => void) => void }>;

const GESTURES = ["pointerdown", "keydown"] as const;

/** Browsers block audio until a user gesture, so music starts on the first interaction unless the toggle was used first. */
export function mountRetroMusic(input: Readonly<{
  toggle: HTMLButtonElement;
  player: MusicPlayer;
  gestures: GestureTarget;
}>): void {
  const { toggle, player, gestures } = input;
  const render = () => {
    const playing = player.isPlaying();
    toggle.setAttribute("aria-pressed", String(playing));
    toggle.textContent = playing ? "♪ Música: sí" : "♪ Música: no";
  };
  const removeGestures = () => { for (const type of GESTURES) gestures.removeEventListener(type, onFirstGesture); };
  function onFirstGesture(event: Event): void {
    if (event.target === toggle) return;
    removeGestures();
    player.start();
    render();
  }
  toggle.addEventListener("click", () => {
    removeGestures();
    if (player.isPlaying()) player.stop();
    else player.start();
    render();
  });
  for (const type of GESTURES) gestures.addEventListener(type, onFirstGesture);
  render();
}
