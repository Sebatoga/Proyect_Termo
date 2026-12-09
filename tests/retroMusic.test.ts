import { describe, expect, it } from "vitest";
import { mountRetroMusic, noteFrequency } from "../src/console/retroMusic";
import type { MusicPlayer } from "../src/console/retroMusic";
import { ElementStub } from "./deviceSerialControls";

class ToggleStub extends ElementStub {
  readonly attributes = new Map<string, string>();
  setAttribute(name: string, value: string): void { this.attributes.set(name, value); }
}

const setup = () => {
  let playing = false;
  const player: MusicPlayer = { start: () => { playing = true; }, stop: () => { playing = false; }, isPlaying: () => playing };
  const toggle = new ToggleStub();
  const gestures = new EventTarget();
  mountRetroMusic({ toggle: toggle as unknown as HTMLButtonElement, player, gestures });
  return { toggle, gestures, isPlaying: () => playing };
};

describe("retro music", () => {
  it("tunes A4 to 440 Hz and octaves by doubling", () => {
    expect(noteFrequency("A4")).toBe(440);
    expect(noteFrequency("A5")).toBeCloseTo(880, 9);
    expect(noteFrequency("C4")).toBeCloseTo(261.626, 3);
  });

  it("stays silent until the first gesture, then starts", () => {
    const music = setup();
    expect(music.isPlaying()).toBe(false);
    expect(music.toggle.attributes.get("aria-pressed")).toBe("false");

    music.gestures.dispatchEvent(new Event("pointerdown"));

    expect(music.isPlaying()).toBe(true);
    expect(music.toggle.attributes.get("aria-pressed")).toBe("true");
  });

  it("does not restart on later gestures once the toggle turned it off", () => {
    const music = setup();
    music.gestures.dispatchEvent(new Event("keydown"));
    music.toggle.dispatchEvent(new Event("click"));
    music.gestures.dispatchEvent(new Event("pointerdown"));

    expect(music.isPlaying()).toBe(false);
    expect(music.toggle.textContent).toBe("♪ Música: no");
  });

  it("lets the toggle be the first gesture without a double start-stop", () => {
    const music = setup();
    const click = new Event("pointerdown");
    Object.defineProperty(click, "target", { value: music.toggle });
    music.gestures.dispatchEvent(click);
    music.toggle.dispatchEvent(new Event("click"));

    expect(music.isPlaying()).toBe(true);
  });
});
