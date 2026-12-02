import type { PlaygroundSongOutput } from "@/lib/playground-api";
import type { SongOutput } from "@/lib/song-api";

/**
 * Admin "Sampel Landing" → song page preview, for screen-recording content. A playground sample is
 * not a customer song (no /songs/{id}), so the admin page hands its data to the preview tab through
 * localStorage and the song page renders it in demo mode, with no song or payment API calls.
 */
const KEY = (id: string) => `sample-preview:${id}`;

export function saveSamplePreview(song: PlaygroundSongOutput): void {
  try {
    window.localStorage.setItem(KEY(song.id), JSON.stringify(song));
  } catch {
    // Storage full or blocked: the preview tab shows "not found".
  }
}

export function readSamplePreview(id: string): PlaygroundSongOutput | null {
  try {
    const raw = window.localStorage.getItem(KEY(id));
    return raw ? (JSON.parse(raw) as PlaygroundSongOutput) : null;
  } catch {
    return null;
  }
}

const TAG = /^\[(.+)\]$/;
const isChorus = (tag: string) => /chorus|reff|refrain/i.test(tag) && !/pre/i.test(tag);

/** Lyrics from the start through the end of the first chorus, like the locked song page. */
export function lyricsUntilFirstChorus(lyrics: string): string {
  const lines = lyrics.split("\n");
  let inChorus = false;
  for (let i = 0; i < lines.length; i++) {
    const tag = lines[i]?.trim().match(TAG);
    if (!tag) continue;
    if (inChorus) return lines.slice(0, i).join("\n").trim();
    if (isChorus(tag[1] ?? "")) inChorus = true;
  }
  return lyrics.trim();
}

/** The sample as a song: locked (preview + unlock panel) or unlocked (full song + lyrics). */
export function sampleToSong(s: PlaygroundSongOutput, unlocked: boolean): SongOutput {
  return {
    id: s.id,
    job_id: "",
    title: s.title,
    genre: "",
    vocal_gender: "",
    language: "",
    mood: "",
    duration_sec: s.duration_sec,
    preview_duration_sec: s.duration_sec,
    preview_url: s.audio_url,
    lyrics_preview: lyricsUntilFirstChorus(s.lyrics),
    audio_url: unlocked ? s.audio_url : undefined,
    lyrics: unlocked ? s.lyrics : undefined,
    is_unlocked: unlocked,
    expires_at: null,
    created_at: s.created_at,
  };
}
