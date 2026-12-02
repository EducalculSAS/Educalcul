import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { NextRequest } from "next/server";
import { GOOGLE_STATE_COOKIE, googleStateMatches, newGoogleState } from "@/lib/googleOAuthState";

describe("googleStateMatches", () => {
  it("accepte le même état, refuse tout le reste", () => {
    const s = newGoogleState();
    expect(s.length).toBeGreaterThanOrEqual(32);
    expect(googleStateMatches(s, s)).toBe(true);
    expect(googleStateMatches(s, newGoogleState())).toBe(false);
    expect(googleStateMatches(s, null)).toBe(false);
    expect(googleStateMatches(undefined, s)).toBe(false);
    expect(googleStateMatches("", "")).toBe(false);
    expect(googleStateMatches("court", "court")).toBe(false); // un état trop court n'a jamais été tiré par le serveur
    expect(googleStateMatches(s, s + "x")).toBe(false);
  });
  it("tire des valeurs différentes à chaque fois", () => {
    expect(new Set(Array.from({ length: 50 }, newGoogleState)).size).toBe(50);
  });
});

describe("/api/auth/google (start + callback)", () => {
  const fetchMock = vi.fn();
  beforeEach(() => {
    vi.stubEnv("NEXT_PUBLIC_GOOGLE_CLIENT_ID", "client-id-test");
    vi.stubEnv("GOOGLE_CLIENT_ID", "client-id-test");
    vi.stubEnv("GOOGLE_CLIENT_SECRET", "secret-test");
    vi.stubEnv("NEXT_PUBLIC_SUPABASE_URL", "http://localhost:54321");
    vi.stubEnv("NEXT_PUBLIC_SUPABASE_ANON_KEY", "anon-test");
    vi.stubGlobal("fetch", fetchMock);
    fetchMock.mockReset();
  });
  afterEach(() => {
    vi.unstubAllEnvs();
    vi.unstubAllGlobals();
  });

  it("start : pose un cookie httpOnly et envoie le même state à Google", async () => {
    const { GET } = await import("@/app/api/auth/google/start/route");
    const res = await GET();
    expect(res.status).toBe(307);
    const loc = new URL(res.headers.get("location")!);
    expect(loc.origin + loc.pathname).toBe("https://accounts.google.com/o/oauth2/v2/auth");
    const state = loc.searchParams.get("state")!;
    expect(state.length).toBeGreaterThanOrEqual(32);
    const cookie = res.cookies.get(GOOGLE_STATE_COOKIE)!;
    expect(cookie.value).toBe(state);
    const raw = res.headers.get("set-cookie")!;
    expect(raw).toMatch(/HttpOnly/i);
    expect(raw).toMatch(/SameSite=lax/i);
  });

  it("callback : sans state, ou avec un state qui n'est pas celui du cookie, on ne parle JAMAIS à Google", async () => {
    const { GET } = await import("@/app/api/auth/google/callback/route");
    const good = newGoogleState();
    const cases: Array<[string, string | null]> = [
      ["http://localhost/api/auth/google/callback?code=abc", null], // lien piégé : pas de state
      [`http://localhost/api/auth/google/callback?code=abc&state=${newGoogleState()}`, good], // state d'un autre navigateur
      [`http://localhost/api/auth/google/callback?code=abc&state=${good}`, null], // pas de cookie
    ];
    for (const [url, cookie] of cases) {
      const req = new NextRequest(url, { headers: cookie ? { cookie: `${GOOGLE_STATE_COOKIE}=${cookie}` } : {} });
      const res = await GET(req);
      expect(res.status).toBe(307);
      const loc = res.headers.get("location")!;
      expect(loc).toContain("/auth/connexion?error=oauth");
      expect(loc).not.toContain("access_token");
    }
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it("callback : avec le bon state, l'échange du code a bien lieu", async () => {
    fetchMock.mockResolvedValue(new Response(JSON.stringify({ error: "invalid_grant" }), { status: 400 }));
    const { GET } = await import("@/app/api/auth/google/callback/route");
    const s = newGoogleState();
    const req = new NextRequest(`http://localhost/api/auth/google/callback?code=abc&state=${s}`, { headers: { cookie: `${GOOGLE_STATE_COOKIE}=${s}` } });
    const res = await GET(req);
    expect(fetchMock).toHaveBeenCalledTimes(1);
    expect(String(fetchMock.mock.calls[0][0])).toBe("https://oauth2.googleapis.com/token");
    expect(res.headers.get("location")).toContain("/auth/connexion?error=oauth"); // échec côté Google, simulé
  });
});
