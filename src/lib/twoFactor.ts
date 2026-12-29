import { createHash, randomInt, randomUUID } from "crypto";

export function generateTwoFactorCode(): string {
  return String(randomInt(0, 1_000_000)).padStart(6, "0");
}

export function hashTwoFactorValue(value: string): string {
  return createHash("sha256").update(value).digest("hex");
}

export function generateTwoFactorSessionToken(): string {
  return randomUUID();
}
