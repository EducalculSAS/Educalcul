import type { Metadata } from "next";
import LegalPageRenderer from "@/components/LegalPageRenderer";
import { socialMeta } from "@/lib/seo/meta";

export const revalidate = 86400;

export const metadata: Metadata = {
  title: "Conditions générales de vente",
  description: "Conditions générales de vente d'Educalcul : abonnements, tarifs, paiement, renouvellement, résiliation et droit de rétractation.",
  alternates: { canonical: "https://educalcul.com/cgv" },
  ...socialMeta({ title: "CGV Educalcul", description: "Conditions générales de vente d'Educalcul.", path: "/cgv" }),
};

export default function CGV() {
  return <LegalPageRenderer slug="cgv" />;
}
