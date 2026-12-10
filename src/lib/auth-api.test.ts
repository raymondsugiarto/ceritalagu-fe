import { afterEach, describe, expect, it, vi } from "vitest";
import { authApi } from "./auth-api";

function mockFetch(data: unknown) {
  const fn = vi
    .fn()
    .mockImplementation(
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

describe("authApi password reset", () => {
  it("forgotPassword posts the email to the reset route", async () => {
    const fetchFn = mockFetch({
      email: "ana@example.com",
      expires_in_sec: 600,
      resend_after_sec: 60,
    });
    await authApi.forgotPassword("ana@example.com");
    const [url, init] = fetchFn.mock.calls[0]! as [string, RequestInit];
    expect(new URL(url).pathname).toBe("/api/v1/auth/password/forgot");
    expect(JSON.parse(init.body as string)).toEqual({ email: "ana@example.com" });
  });

  it("verifyResetCode returns the reset token and sends the code in the body", async () => {
    const fetchFn = mockFetch({ reset_token: "rt-1", expires_in_sec: 900 });
    const out = await authApi.verifyResetCode("ana@example.com", "123456");
    const [url, init] = fetchFn.mock.calls[0]! as [string, RequestInit];
    expect(new URL(url).pathname).toBe("/api/v1/auth/password/forgot/verify");
    expect(JSON.parse(init.body as string)).toEqual({ email: "ana@example.com", code: "123456" });
    expect(out.reset_token).toBe("rt-1");
  });

  it("resetPassword sends the token and the new password", async () => {
    const fetchFn = mockFetch({ message: "password reset" });
    await authApi.resetPassword("rt-1", "kata-sandi-baru");
    const [url, init] = fetchFn.mock.calls[0]! as [string, RequestInit];
    expect(new URL(url).pathname).toBe("/api/v1/auth/password/reset");
    expect(JSON.parse(init.body as string)).toEqual({
      reset_token: "rt-1",
      password: "kata-sandi-baru",
    });
  });
});
