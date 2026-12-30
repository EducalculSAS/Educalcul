import Emblem3D from "@/components/Emblem3D";

/** Leçon fermée par la formule : son contenu n'a pas été envoyé par le serveur. */
export default function LockedLesson() {
  return (
    <div className="not-prose text-center bg-white rounded-[20px] p-6 shadow-sm border border-[rgba(197,161,72,0.25)]">
      <Emblem3D kind="lock" size={80} className="mx-auto mb-3" />
      <h2 className="text-xl font-bold text-[var(--greek-blue)] mb-1">Cette leçon est verrouillée</h2>
      <p className="text-sm text-gray-500">Elle fait partie des formules Solo et Family. Demande à tes parents !</p>
    </div>
  );
}
