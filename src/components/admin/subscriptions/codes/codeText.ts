import type { ReferralCode } from "../types";

/** Seuls les codes promo en pourcentage changent le prix payé (voir api/create-checkout-session). */
export function discountText(code: Pick<ReferralCode, "discount_type" | "discount_value">): string {
  if (code.discount_type === "percent") return `−${Math.min(90, Number(code.discount_value))} %`;
  return code.discount_type === "fixed" ? `−${code.discount_value} € (sans effet)` : `${code.discount_value} mois offerts (sans effet)`;
}

export const isExpired = (code: Pick<ReferralCode, "valid_until">, now = Date.now()) => !!code.valid_until && Date.parse(code.valid_until) < now;
