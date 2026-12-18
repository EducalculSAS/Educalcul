import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { cronAuthHeader, cronSecretGuard, isCronRequest } from "@/lib/cronAuth";

const req = (auth?: string) => new Request("http://localhost/api/cron/x", { headers: auth ? { authorization: auth } : {} });

const previous = process.env.CRON_SECRET;
beforeEach(() => { process.env.CRON_SECRET = "s3cret"; });
afterEach(() => { if (previous === undefined) delete process.env.CRON_SECRET; else process.env.CRON_SECRET = previous; });

describe("cronSecretGuard", () => {
  it("renvoie 500 si le secret n'est pas configuré", async () => {
    delete process.env.CRON_SECRET;
    const res = cronSecretGuard(req("Bearer undefined"));
    expect(res?.status).toBe(500);
    expect(await res?.json()).toEqual({ error: "CRON_SECRET not configured" });
  });

  it("renvoie 401 si l'en-tête est absent ou incorrect", async () => {
    for (const auth of [undefined, "Bearer autre", "s3cret"]) {
      const res = cronSecretGuard(req(auth));
      expect(res?.status).toBe(401);
      expect(await res?.json()).toEqual({ error: "Unauthorized" });
    }
  });

  it("renvoie null avec le bon en-tête", () => {
    expect(cronSecretGuard(req("Bearer s3cret"))).toBeNull();
  });
});

describe("isCronRequest", () => {
  it("n'accepte que le bon en-tête", () => {
    expect(isCronRequest(req("Bearer s3cret"))).toBe(true);
    expect(isCronRequest(req("Bearer autre"))).toBe(false);
    expect(isCronRequest(req())).toBe(false);
  });

  it("refuse tout si le secret n'est pas configuré", () => {
    delete process.env.CRON_SECRET;
    expect(isCronRequest(req("Bearer undefined"))).toBe(false);
  });
});

describe("cronAuthHeader", () => {
  it("construit l'en-tête Authorization", () => {
    expect(cronAuthHeader()).toEqual({ Authorization: "Bearer s3cret" });
  });
});
