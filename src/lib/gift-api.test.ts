import { afterEach, describe, expect, it, vi } from "vitest";
import { cleanPassCodeInput, giftApi, isValidPassCode, passCodeProblem, toGiftRows } from "./gift-api";

function mockFetch(data: unknown) {
  const fn = vi.fn().mockImplementation(
    async () =>
      new Response(
        JSON.stringify({ code: "SUCCESS", message: "ok", errors: [], data, timestamp: "t" }),
        { status: 200, headers: { "Content-Type": "application/json" } },
      ),
  );
  vi.stubGlobal("fetch", fn);
  return fn;
}

afterEach(() => vi.unstubAllGlobals());

describe("giftApi (recipient)", () => {
  it("open() posts the code in the JSON body, never in the URL", async () => {
    const fetchFn = mockFetch({ opened: true });
    await giftApi.open("tok-123", "AB2C3");
    const [url, init] = fetchFn.mock.calls[0]! as [string, RequestInit];
    expect(new URL(url).pathname).toBe("/api/v1/gifts/tok-123/open");
    expect(new URL(url).search).toBe("");
    expect(JSON.parse(init.body as string)).toEqual({ pass_code: "AB2C3" });
  });

  it("recipient calls send no Authorization header, even when a buyer is signed in", async () => {
    localStorage.setItem("app.token", "buyer-secret");
    const fetchFn = mockFetch({ title: "t", lyrics: "l", duration_sec: 1 });
    await giftApi.get("tok-123");
    const [, init] = fetchFn.mock.calls[0]! as [string, RequestInit];
    expect((init.headers as Record<string, string>).Authorization).toBeUndefined();
    localStorage.removeItem("app.token");
  });

  it("audioUrl() adds download=1 only when asked", () => {
    expect(giftApi.audioUrl("tok-123")).toBe("/api/v1/gifts/tok-123/audio");
    expect(giftApi.audioUrl("tok-123", { download: true })).toBe("/api/v1/gifts/tok-123/audio?download=1");
  });
});

describe("giftApi (buyer)", () => {
  it("create() posts to the song's gift endpoint", async () => {
    const fetchFn = mockFetch({ id: "g1" });
    await giftApi.create("song-9");
    const url = new URL(fetchFn.mock.calls[0]![0] as string);
    expect(url.pathname).toBe("/api/v1/songs/song-9/gift");
  });

  it("setPassCode() puts the code in the body", async () => {
    const fetchFn = mockFetch({ id: "g1" });
    await giftApi.setPassCode("g1", "ab2c3", "gift_box");
    const [url, init] = fetchFn.mock.calls[0]! as [string, RequestInit];
    expect(new URL(url).pathname).toBe("/api/v1/gifts/g1/pass-code");
    expect(init.method).toBe("PUT");
    expect(JSON.parse(init.body as string)).toEqual({ pass_code: "ab2c3", animation_code: "gift_box" });
  });
});

describe("toGiftRows", () => {
  it("gives each purchased song a row, with or without a gift", () => {
    const rows = toGiftRows({
      songs: [
        { song_id: "s1", title: "A", paid_at: "2026-12-01T00:00:00Z" },
        {
          song_id: "s2",
          title: "B",
          paid_at: "2026-12-02T00:00:00Z",
          gift: { id: "g2", song_id: "s2", token: "t2", link_path: "/gift/t2", status: "active", has_pass_code: true, animation_code: "envelope", opened_count: 0 },
        },
      ],
    });
    expect(rows).toHaveLength(2);
    expect(rows[0]).toMatchObject({ songId: "s1", hasGift: false });
    expect(rows[1]).toMatchObject({ songId: "s2", hasGift: true, linkPath: "/gift/t2" });
  });
});

describe("pass code input", () => {
  it("cleanPassCodeInput uppercases, drops characters outside letters and digits, and keeps 5", () => {
    expect(cleanPassCodeInput("ab-2c3x9")).toBe("AB2C3");
    expect(cleanPassCodeInput("  q w e r t y ")).toBe("QWERT");
  });

  it("passCodeProblem explains why a typed code cannot be saved", () => {
    expect(passCodeProblem("")).toBeNull();
    expect(passCodeProblem("AB2C3")).toBeNull();
    expect(passCodeProblem("OPPPP")).toBe("chars");
    expect(passCodeProblem("AB1C")).toBe("chars");
    expect(passCodeProblem("ABC")).toBe("length");
  });

  it("isValidPassCode excludes 0, O, 1 and I", () => {
    expect(isValidPassCode("AB2C3")).toBe(true);
    expect(isValidPassCode("AB0C3")).toBe(false);
    expect(isValidPassCode("ABIC3")).toBe(false);
    expect(isValidPassCode("ABCD")).toBe(false);
  });
});
