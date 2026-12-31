/** Règles d'un code saisi, communes à l'écran d'inscription et au paiement. Importable côté client. */
export interface CodeRow {
  discount_type: string;
  discount_value: number | string;
  valid_until: string | null;
  max_uses: number | null;
  current_uses: number;
  owner_user_id: number | null;
}

export function codeProblem(code: CodeRow, now = Date.now()): string | null {
  if (code.discount_type !== "percent") return "Code invalide ou expiré";
  if (code.valid_until && Date.parse(code.valid_until) < now) return "Ce code a expiré";
  if (code.max_uses !== null && code.current_uses >= code.max_uses) return "Ce code a atteint sa limite d'utilisation";
  return null;
}

/** Code d'un parent : une semaine offerte. Code promo de l'équipe : une remise en pourcentage. */
export interface CodeBenefit {
  referral: boolean;
  percent: number;
}

export const codeBenefit = (code: CodeRow): CodeBenefit => ({
  referral: !!code.owner_user_id,
  percent: code.owner_user_id ? 0 : Math.min(90, Math.max(0, Number(code.discount_value) || 0)),
});

export const benefitText = (b: CodeBenefit) => (b.referral ? "une semaine gratuite en plus de l'essai" : `-${b.percent} % sur le prix`);

/** Nouveau code, sans les caractères qu'on confond (I, O, 0, 1). */
export function generateReferralCode(length = 8): string {
  const chars = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
  return Array.from({ length }, () => chars[Math.floor(Math.random() * chars.length)]).join("");
}
