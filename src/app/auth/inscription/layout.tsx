import type { Metadata } from "next";
import { socialMeta } from "@/lib/seo/meta";

const BASE = "https://educalcul.com";

export const metadata: Metadata = {
  title: "Inscription : Essai gratuit 7 jours",
  description: "Créez votre compte Educalcul : 7 jours d'essai gratuit au premier abonnement, sans engagement, résiliable à tout moment.",
  alternates: { canonical: `${BASE}/auth/inscription` },
  ...socialMeta({ title: "Inscription Educalcul : Essai gratuit 7 jours", description: "Créez votre compte : 7 jours d'essai gratuit au premier abonnement, sans engagement.", path: "/auth/inscription" }),
};

export default function InscriptionLayout({ children }: { children: React.ReactNode }) {
  return children;
}
