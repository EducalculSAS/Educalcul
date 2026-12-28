import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { retryStalledRead } from "@/lib/retryStalledRead";

/** Première demande muette (ne répond qu'à l'abandon), les suivantes répondent. */
const fetchMock = vi.fn();
const silent = (_: unknown, init?: RequestInit) =>
  new Promise((_resolve, reject) => init?.signal?.addEventListener("abort", () => reject(new Error("abandon"))));

beforeEach(() => {
  vi.useFakeTimers();
  vi.spyOn(console, "warn").mockImplementation(() => {});
  fetchMock.mockReset().mockResolvedValue(new Response("ok"));
  vi.stubGlobal("fetch", fetchMock);
});
afterEach(() => { vi.useRealTimers(); vi.unstubAllGlobals(); vi.restoreAllMocks(); });

it("relance une lecture restée muette", async () => {
  fetchMock.mockImplementationOnce(silent);
  const response = retryStalledRead("http://base/courses");
  await vi.advanceTimersByTimeAsync(5_000);
  expect(await (await response).text()).toBe("ok");
  expect(fetchMock).toHaveBeenCalledTimes(2);
});

it("ne relance ni une écriture, ni une vraie erreur réseau", async () => {
  await retryStalledRead("http://base/courses", { method: "POST" });
  expect(fetchMock).toHaveBeenCalledTimes(1);
  expect(fetchMock.mock.calls[0][1].signal).toBeUndefined();
  fetchMock.mockRejectedValueOnce(new Error("réseau"));
  await expect(retryStalledRead("http://base/courses")).rejects.toThrow("réseau");
  expect(fetchMock).toHaveBeenCalledTimes(2);
});
