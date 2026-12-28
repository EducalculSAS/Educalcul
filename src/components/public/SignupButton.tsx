import type { ComponentProps } from "react";
import { ArrowRight } from "lucide-react";
import GlassButton from "@/components/ui/GlassButton";

/**
 * Bouton d'inscription des pages publiques. Inscriptions ouvertes : le bouton donné, vers l'inscription. Coupées :
 * « Inscriptions bientôt ouvertes », vers la page Contact. `open` vient de fetchSignupsOpen(), lu par la page (serveur).
 */
export default function SignupButton({ open, children, ...props }: { open: boolean } & Omit<ComponentProps<typeof GlassButton>, "href" | "onClick">) {
  return (
    <GlassButton {...props} href={open ? "/auth/inscription" : "/contact"}>
      {open ? children : <span className="inline-flex items-center gap-2">Inscriptions bientôt ouvertes <ArrowRight className="w-4 h-4" /></span>}
    </GlassButton>
  );
}
