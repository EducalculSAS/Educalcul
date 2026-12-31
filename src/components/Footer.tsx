"use client";

import Image from "next/image";
import { Mail } from "lucide-react";
import GlassButton from "@/components/ui/GlassButton";
import { useFeatures } from "@/lib/useFeatures";

const NAV_COLS = [
  {
    title: "Explorer",
    links: [
      { label: "Offres", href: "/offres" },
      { label: "Calia", href: "/calia-tuteur-ia-maths" },
      { label: "Programmes", href: "/programmes" },
      { label: "Tarifs", href: "/tarifs" },
      { label: "Méthode pédagogique", href: "/methode-pedagogique" },
      { label: "À propos", href: "/a-propos" },
    ],
  },
  {
    title: "Compte",
    links: [
      { label: "Se connecter", href: "/auth/connexion" },
      { label: "Créer un compte", href: "/auth/inscription" },
    ],
  },
  {
    title: "Aide",
    links: [
      { label: "FAQ", href: "/faq" },
      { label: "Contact", href: "/contact" },
      { label: "Mentions légales", href: "/mentions-legales" },
      { label: "Confidentialité", href: "/politique-confidentialite" },
      { label: "CGU", href: "/cgu" },
      { label: "CGV", href: "/cgv" },
    ],
  },
];

export default function Footer() {
  const currentYear = new Date().getFullYear();
  const signupsOpen = useFeatures().isOn("signups");

  return (
    <footer style={{ background: "var(--greek-blue)" }} className="text-white mt-auto">
      <div className="container mx-auto px-6 py-16 max-w-6xl">
        <div className="grid grid-cols-2 md:grid-cols-4 gap-x-4 gap-y-10 md:gap-10">

          {/* Brand */}
          <div className="col-span-2 md:col-span-1">
            <Image src="/logo.png" alt="Educalcul" width={84} height={48} className="h-12 w-auto object-contain mb-5" />
            <p className="text-sm leading-relaxed mb-4" style={{ color: "rgba(255,255,255,0.55)" }}>
              Plateforme d&apos;apprentissage des mathématiques, du CP à la Terminale.
              Cours, exercices corrigés, tuteur IA et suivi pour les parents.
            </p>
            <a href="mailto:contact@educalcul.com"
              className="flex items-center gap-2 text-sm transition-colors hover:text-white"
              style={{ color: "rgba(255,255,255,0.55)" }}
            >
              <Mail className="w-4 h-4 shrink-0" />
              contact@educalcul.com
            </a>
          </div>

          {/* Nav cols */}
          {NAV_COLS.map((col) => (
            <div key={col.title} className={col.title === "Compte" ? "order-last col-span-2 md:order-none md:col-span-1" : ""}>
              <p
                className="text-xs font-bold mb-4 text-center font-[family-name:var(--font-display)]"
                style={{ color: "var(--greek-gold)" }}
              >
                {col.title}
              </p>
              <ul className={col.title === "Compte" ? "grid grid-cols-2 gap-x-4 gap-y-2 md:grid-cols-1" : "space-y-2"}>
                {col.links
                  .map((l) => (l.href === "/auth/inscription" && !signupsOpen ? { label: "Inscriptions bientôt", href: "/contact" } : l))
                  .map((l) => (
                  <li key={l.href}>
                    <GlassButton
                      href={l.href}
                      variant="light"
                      size="sm"
                      fullWidth
                      className="max-sm:!px-2 whitespace-nowrap"
                    >
                      {l.label}
                    </GlassButton>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>

        {/* Divider */}
        <div className="my-10 h-px" style={{ background: "rgba(197,161,72,0.2)" }} />

        {/* Bottom */}
        <div className="flex flex-col sm:flex-row items-center justify-between gap-4">
          {/* La page est rendue d'avance : au nouvel an, l'année du navigateur diffère de celle du serveur. */}
          <p className="text-xs" style={{ color: "rgba(255,255,255,0.55)" }} suppressHydrationWarning>
            &copy; {currentYear} Educalcul. Tous droits réservés.
          </p>
        </div>
      </div>
    </footer>
  );
}
