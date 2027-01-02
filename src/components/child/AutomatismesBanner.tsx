import { Play } from "lucide-react";
import Emblem3D from "@/components/Emblem3D";
import GlassButton from "@/components/ui/GlassButton";

/** Bloc mis en avant du tableau de bord élève. */
export default function AutomatismesBanner() {
  return (
    <section className="bg-white rounded-[20px] p-6 shadow-sm border-2 border-[var(--greek-gold)] mb-5 flex flex-col sm:flex-row items-center gap-4 text-center sm:text-left">
      <Emblem3D kind="calculator" size={64} />
      <div className="flex-1">
        <h2 className="text-xl font-bold text-[var(--greek-blue)]">Automatismes</h2>
        <p className="text-sm text-gray-500">Quelques minutes de calcul mental de ta classe, corrigé tout de suite.</p>
      </div>
      <GlassButton href="/child/automatismes" variant="navy">
        <Play className="w-4 h-4" /> S&apos;entraîner
      </GlassButton>
    </section>
  );
}
