import { describe, expect, it, vi } from "vitest";
import { standardCsp, strictCsp } from "@/lib/csp";

vi.mock("next/headers", () => ({ cookies: async () => ({ get: () => undefined, getAll: () => [] }) }));
vi.mock("@/lib/supabaseClient", () => {
  const chain: Record<string, unknown> = {};
  for (const m of ["select", "eq", "limit"]) chain[m] = () => chain;
  chain.maybeSingle = async () => ({ data: null, error: null });
  (chain as { then: unknown }).then = (res: (v: unknown) => void) => res({ data: [], error: null });
  return { supabaseAdmin: { from: () => chain } };
});
vi.mock("@/lib/apiAuth", () => ({ getAuthIdentityOnly: async () => null }));

describe("CSP : jsdelivr limité à Pyodide pour les scripts", () => {
  const scriptSrc = (csp: string) => csp.split("; ").find((d) => d.startsWith("script-src"))!;
  it("pages à nonce et pages pré-rendues n'autorisent pas tout le CDN en script", () => {
    for (const csp of [strictCsp("abc"), standardCsp("/"), standardCsp("/offres")]) {
      const s = scriptSrc(csp);
      expect(s).toContain("https://cdn.jsdelivr.net/pyodide/");
      expect(s).not.toMatch(/https:\/\/cdn\.jsdelivr\.net(?!\/pyodide\/)/);
    }
  });
  it("les pages à nonce n'ont pas 'unsafe-inline' pour les scripts", () => {
    expect(scriptSrc(strictCsp("abc"))).not.toContain("'unsafe-inline'");
  });
});

describe("routes publiques : rien d'utile à un visiteur anonyme", () => {
  it("/api/admin/impersonate/status : 401 sans corps, plus de {active:false}", async () => {
    const { GET } = await import("@/app/api/admin/impersonate/status/route");
    const res = await GET();
    expect(res.status).toBe(401);
    expect(await res.text()).toBe("");
  });

  it("/api/auth/resolve-destination : 401 sans champ dest", async () => {
    const { GET } = await import("@/app/api/auth/resolve-destination/route");
    const res = await GET(new Request("http://localhost/api/auth/resolve-destination"));
    expect(res.status).toBe(401);
    const body = await res.json();
    expect(body).not.toHaveProperty("dest");
  });

  it("/api/health : ni latence ni horodatage", async () => {
    const { GET } = await import("@/app/api/health/route");
    const res = await GET(new Request("http://localhost/api/health?db=0"));
    const body = await res.json();
    expect(body).toEqual({ status: "ok", db: "skipped" });
  });
});
