import { afterEach, describe, expect, it, vi } from "vitest";
import { affiliateAdminApi, affiliateApi } from "./affiliate-api";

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

describe("affiliateAdminApi", () => {
  it("list(status) calls the admin endpoint with the status filter", async () => {
    const fetchFn = mockFetch([]);
    await affiliateAdminApi.list("pending");
    const url = new URL(fetchFn.mock.calls[0]![0] as string);
    expect(url.pathname + url.search).toBe("/api/v1/admin/affiliates?status=pending");
  });

  it("list() without status asks for every affiliate", async () => {
    const fetchFn = mockFetch([]);
    await affiliateAdminApi.list();
    const url = new URL(fetchFn.mock.calls[0]![0] as string);
    expect(url.search).toBe("");
  });

  it("revealAccount posts and returns the number", async () => {
    const fetchFn = mockFetch({ bank_account_number: "1234567890" });
    const n = await affiliateAdminApi.revealAccount("a/1");
    expect(n).toBe("1234567890");
    const [u, init] = fetchFn.mock.calls[0]!;
    expect(new URL(u as string).pathname).toBe("/api/v1/admin/affiliates/a%2F1/reveal-account");
    expect((init as RequestInit).method).toBe("POST");
  });
});

describe("affiliateApi", () => {
  it("me() reads the customer endpoint with the session cookie", async () => {
    const fetchFn = mockFetch({ id: "1", status: "pending", commissions: [], payouts: [] });
    await affiliateApi.me();
    const [url, init] = fetchFn.mock.calls[0]!;
    expect(new URL(url as string).pathname).toBe("/api/v1/affiliate/me");
    expect((init as RequestInit).method).toBe("GET");
  });

  it("updateBank() puts to /affiliate/me/bank", async () => {
    const fetchFn = mockFetch({});
    const bank = { bank_name: "BCA", bank_account_number: "123456", bank_account_holder: "Rina" };
    await affiliateApi.updateBank(bank);
    expect(new URL(fetchFn.mock.calls[0]![0] as string).pathname).toBe("/api/v1/affiliate/me/bank");
    expect((fetchFn.mock.calls[0]![1] as RequestInit).method).toBe("PUT");
  });

  it("signUp() posts the application to /affiliate/sign-up", async () => {
    const fetchFn = mockFetch({ status: "pending" });
    const input = {
      name: "Rina",
      email: "rina@example.com",
      phone: "08123456789",
      username: "rina.k",
      password: "secret-pass",
      password_confirm: "secret-pass",
      code: "RINA",
      promo_channel: "",
      bank_name: "BCA",
      bank_account_number: "123456",
      bank_account_holder: "Rina",
    };
    const out = await affiliateApi.signUp(input);
    const [url, init] = fetchFn.mock.calls[0]!;
    expect(new URL(url as string).pathname).toBe("/api/v1/affiliate/sign-up");
    expect((init as RequestInit).method).toBe("POST");
    expect(JSON.parse((init as RequestInit).body as string)).toEqual(input);
    expect(out.status).toBe("pending");
  });

  it("signIn() posts credentials to /affiliate/sign-in and returns the dashboard data", async () => {
    const fetchFn = mockFetch({ id: "1", status: "active", commissions: [], payouts: [] });
    const me = await affiliateApi.signIn({ username: "rina.k", password: "secret-pass" });
    const [url, init] = fetchFn.mock.calls[0]!;
    expect(new URL(url as string).pathname).toBe("/api/v1/affiliate/sign-in");
    expect((init as RequestInit).method).toBe("POST");
    expect(JSON.parse((init as RequestInit).body as string)).toEqual({
      username: "rina.k",
      password: "secret-pass",
    });
    expect(me.status).toBe("active");
  });

  it("signOut() posts to /affiliate/sign-out", async () => {
    const fetchFn = mockFetch(null);
    await affiliateApi.signOut();
    const [url, init] = fetchFn.mock.calls[0]!;
    expect(new URL(url as string).pathname).toBe("/api/v1/affiliate/sign-out");
    expect((init as RequestInit).method).toBe("POST");
  });
});

describe("affiliateAdminApi.setPassword", () => {
  it("posts the new password to the admin route", async () => {
    const fetchFn = mockFetch(null);
    await affiliateAdminApi.setPassword("a/1", "new-secret-1");
    const [url, init] = fetchFn.mock.calls[0]!;
    expect(new URL(url as string).pathname).toBe("/api/v1/admin/affiliates/a%2F1/password");
    expect((init as RequestInit).method).toBe("POST");
    expect(JSON.parse((init as RequestInit).body as string)).toEqual({ password: "new-secret-1" });
  });
});
