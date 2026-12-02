import { describe, expect, it } from "vitest";
import { lyricsUntilFirstChorus, sampleToSong } from "./sample-preview";

const lyrics = "[Verse 1]\na\nb\n[Pre-Chorus]\nc\n[Chorus]\nd\ne\n[Verse 2]\nf\n[Chorus]\nd";

describe("sample preview", () => {
  it("cuts the lyrics after the first chorus", () => {
    expect(lyricsUntilFirstChorus(lyrics)).toBe("[Verse 1]\na\nb\n[Pre-Chorus]\nc\n[Chorus]\nd\ne");
  });

  it("keeps all lyrics when there is no chorus", () => {
    expect(lyricsUntilFirstChorus("[Verse]\na\nb")).toBe("[Verse]\na\nb");
  });

  it("maps a sample to a locked or unlocked song", () => {
    const sample = {
      id: "s1",
      title: "T",
      caption: "C",
      lyrics,
      style_prompt: "",
      audio_url: "/a.mp3",
      format: "mp3",
      duration_sec: 120,
      size_bytes: 1,
      provider: "",
      model: "",
      show_on_landing: true,
      landing_order: 0,
      created_at: "2026-12-01T00:00:00Z",
    };
    const locked = sampleToSong(sample, false);
    expect(locked.is_unlocked).toBe(false);
    expect(locked.audio_url).toBeUndefined();
    expect(locked.preview_url).toBe("/a.mp3");
    const full = sampleToSong(sample, true);
    expect(full.audio_url).toBe("/a.mp3");
    expect(full.lyrics).toBe(lyrics);
  });
});
