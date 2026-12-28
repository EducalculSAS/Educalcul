"use client";

import CheckMark from "@/components/ui/CheckMark";
import { useState, useEffect } from "react";
import Link from "@/components/AppLink";
import { Cookie } from "lucide-react";
import GlassButton from "@/components/ui/GlassButton";

function getCookieConsent(): string | null {
  const match = document.cookie.match(/(?:^|; )cookie_consent=([^;]+)/);
  return match ? decodeURIComponent(match[1]) : null;
}

// Un vrai cookie (pas localStorage) : les `localStorage.clear()` des flux de
// déconnexion (Navbar, AdminSidebar, suppression de compte...) effaçaient ce
// choix avec le reste, faisant réapparaître la bannière après une simple
// déconnexion — un cookie dédié survit à tout ça naturellement, 1 an.
// Simple information, sans choix : le site n'utilise que des cookies nécessaires (ni publicité, ni suivi par des tiers).
function setCookieConsent() {
  const maxAge = 60 * 60 * 24 * 365;
  document.cookie = `cookie_consent=accepted; path=/; max-age=${maxAge}; SameSite=Lax`;
}

export default function CookieBanner() {
  // Rendu dès le HTML (affiché avec la page, sans attendre le JavaScript) ; le script de démarrage le masque avant
  // l'affichage si le choix est déjà fait (classe has-consent), puis on le retire ici.
  const [visible, setVisible] = useState(true);

  useEffect(() => {
    if (getCookieConsent()) setVisible(false);
  }, []);

  const close = () => {
    setCookieConsent();
    setVisible(false);
  };

  if (!visible) return null;

  return (
    <div className="cookie-banner fixed bottom-0 left-0 right-0 z-[9998] bg-[var(--greek-blue)] text-white px-4 py-4 shadow-2xl">
      <div className="max-w-5xl mx-auto flex flex-col sm:flex-row items-start sm:items-center gap-4">
        <div className="flex items-start gap-3 flex-1">
          <Cookie className="w-5 h-5 text-[var(--greek-gold)] shrink-0 mt-0.5" />
          <p className="text-sm text-white/90 leading-relaxed">
            Educalcul utilise seulement les cookies nécessaires à son fonctionnement : ni publicité, ni suivi par des tiers.{" "}
            <Link href="/politique-confidentialite" className="text-[var(--greek-gold)] underline hover:no-underline">
              Politique de confidentialité
            </Link>
          </p>
        </div>
        <div className="flex shrink-0 max-sm:self-end">
          <GlassButton onClick={close} variant="gold" size="sm">
            <CheckMark className="w-4 h-4" /> Compris
          </GlassButton>
        </div>
      </div>
    </div>
  );
}
