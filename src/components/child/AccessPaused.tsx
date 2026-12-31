import Emblem3D from "@/components/Emblem3D";
import GlassButton from "@/components/ui/GlassButton";

/** Écran d'un enfant en trop pour la formule du parent : rien d'autre n'est rendu, seule la déconnexion reste. */
export default function AccessPaused({ planName }: { planName: string }) {
  return (
    <main className="min-h-screen bg-[var(--greek-blue)] flex items-center justify-center px-4 py-10">
      <div role="alertdialog" aria-labelledby="pause-title" className="max-w-md w-full text-center bg-white rounded-[20px] p-6 shadow-lg border border-[rgba(197,161,72,0.25)]">
        <div className="mb-4 flex justify-center"><Emblem3D kind="family" size={88} /></div>
        <h1 id="pause-title" className="text-xl font-bold text-[var(--greek-blue)] mb-3">Ton accès est en pause</h1>
        <p className="text-gray-600 mb-2">
          Le compte de ton parent est en formule {planName}, qui comprend un seul enfant.
        </p>
        <p className="text-gray-500 text-sm mb-6">
          Demande-lui d&apos;ouvrir son espace parent. Tes progrès sont gardés et tu retrouves tout avec la formule Family.
        </p>
        <GlassButton href="/logout" variant="navy">Me déconnecter</GlassButton>
      </div>
    </main>
  );
}
