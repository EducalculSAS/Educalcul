"use client";

import Emblem3D from "@/components/Emblem3D";
import { useState, useEffect, useRef } from "react";
import LoaderDots from "@/components/LoaderDots";
import { useRouter } from "next/navigation";
import { supabase } from "@/lib/supabaseClient";
import { Lock, AlertCircle } from "lucide-react";
import { validatePassword } from "@/lib/validation";
import GlassButton from "@/components/ui/GlassButton";
import { authErrorText } from "@/lib/authErrors";
import { passwordRefusal } from "@/lib/passwordRefusal";

export default function UpdatePassword() {
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [status, setStatus] = useState<
    "idle" | "loading" | "success" | "error"
  >("idle");
  const [message, setMessage] = useState("");
  const router = useRouter();
  // Jeton du lien reçu par e-mail ; il n'est consommé qu'à la validation (les antivirus ouvrent les liens).
  const tokenRef = useRef<string | null>(null);
  // Lien reçu par un parent pour son enfant : le navigateur ne doit pas rester connecté au compte de l'enfant.
  const [forChild, setForChild] = useState(false);

  useEffect(() => {
    const query = new URLSearchParams(window.location.search);
    tokenRef.current ??= query.get("token_hash");
    // L'adresse n'est lisible qu'ici (page pré-rendue).
    if (query.get("compte") === "enfant") setForChild(true);
    if (tokenRef.current) return;
    // Le lien de récupération établit la session à partir du fragment de l'URL
    // (#access_token…) de façon ASYNCHRONE. On écoute l'événement d'auth et on
    // ne redirige vers la connexion qu'après un délai si AUCUNE session n'est
    // détectée — sinon on redirigeait trop tôt (course de chargement).
    let sessionSeen = false;
    const { data: sub } = supabase.auth.onAuthStateChange((_event, session) => {
      if (session) sessionSeen = true;
    });
    const timeout = setTimeout(async () => {
      if (sessionSeen) return;
      const { data: { session } } = await supabase.auth.getSession();
      if (!session) router.push("/auth/connexion");
    }, 2500);
    return () => {
      sub.subscription.unsubscribe();
      clearTimeout(timeout);
    };
  }, [router]);

  const handleSubmit = async (e?: React.FormEvent) => {
    e?.preventDefault();

    if (password !== confirmPassword) {
      setStatus("error");
      setMessage("Les mots de passe ne correspondent pas.");
      return;
    }

    const pwError = validatePassword(password);
    if (pwError) {
      setStatus("error");
      setMessage(pwError);
      return;
    }

    setStatus("loading");
    setMessage("");

    try {
      const refused = await passwordRefusal(password);
      if (refused) throw new Error(refused);

      // Ouvre la session du compte visé par le lien, même si un autre compte est connecté ici.
      if (tokenRef.current) {
        const { error: linkError } = await supabase.auth.verifyOtp({ token_hash: tokenRef.current, type: "recovery" });
        if (linkError) throw linkError;
        tokenRef.current = null;
        window.history.replaceState(null, "", window.location.pathname);
      } else if (!(await supabase.auth.getSession()).data.session) {
        throw new Error("Ce lien a expiré. Refaites une demande depuis « Mot de passe oublié ».");
      }

      const { error } = await supabase.auth.updateUser({
        password: password,
      });

      if (error) throw error;

      const notice = fetch("/api/auth/security-email", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ event: "password_changed" }),
      }).catch(console.error);
      // Sans attendre : fermer l'onglet ne doit pas laisser ce navigateur connecté au compte de l'enfant.
      if (forChild) {
        await notice;
        await supabase.auth.signOut({ scope: "local" });
      }

      setStatus("success");
      setMessage(forChild
        ? "Le mot de passe du compte de votre enfant a été changé. Il se connecte avec son pseudo."
        : "Votre mot de passe a été mis à jour avec succès.");

      setTimeout(() => router.push(forChild ? "/auth/connexion" : "/"), 3000);
    } catch (err: unknown) {
      setStatus("error");
      setMessage(authErrorText(err, "Une erreur est survenue lors de la mise à jour du mot de passe."));
    }
  };

  return (
    <div className="w-full max-w-md">
        <div className="bg-white rounded-[20px] shadow-sm border border-[rgba(197,161,72,0.25)] p-8 w-full">
          <div className="text-center mb-8">
            <h1 className="font-[family-name:var(--font-display)] font-bold text-[var(--greek-blue)] text-2xl mb-2">
              Nouveau mot de passe
            </h1>
            <p className="text-gray-600 text-sm">
              Choisissez un nouveau mot de passe sécurisé pour {forChild ? "le compte de votre enfant" : "votre compte"}.
            </p>
          </div>

          {status === "success" ? (
            <div className="text-center animate-fade-bounce">
              <Emblem3D kind="check" size={80} className="mx-auto mb-4" />
              <p className="text-gray-800 mb-6">{message}</p>
              <p className="text-sm text-gray-500">
                Redirection en cours...
              </p>
            </div>
          ) : (
            <form onSubmit={handleSubmit} className="space-y-6">
              {status === "error" && (
                <div className="flex items-center gap-2 px-4 py-3 rounded-xl border text-sm" style={{ background: "var(--greek-blue)", borderColor: "rgba(239,68,68,0.3)", color: "rgba(255,255,255,0.9)" }}>
                  <AlertCircle className="w-4 h-4 text-red-300 shrink-0" />
                  {message}
                </div>
              )}

              <div>
                <label
                  htmlFor="password"
                  className="block text-[var(--greek-blue)] font-bold mb-2 text-sm"
                >
                  Nouveau mot de passe
                </label>
                <div className="relative">
                  <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                    <Lock className="h-5 w-5 text-gray-400" />
                  </div>
                  <input
                    type="password"
                    id="password"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    className="w-full pl-10 pr-4 py-3 border border-[rgba(197,161,72,0.3)] rounded-lg focus:outline-none focus:border-[var(--greek-blue)] focus:ring-1 focus:ring-[var(--greek-blue)]/30 transition-colors"
                    placeholder="••••••••"
                    required
                    minLength={10}
                    disabled={status === "loading"}
                  />
                </div>
              </div>

              <div>
                <label
                  htmlFor="confirmPassword"
                  className="block text-[var(--greek-blue)] font-bold mb-2 text-sm"
                >
                  Confirmer le mot de passe
                </label>
                <div className="relative">
                  <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                    <Lock className="h-5 w-5 text-gray-400" />
                  </div>
                  <input
                    type="password"
                    id="confirmPassword"
                    value={confirmPassword}
                    onChange={(e) => setConfirmPassword(e.target.value)}
                    className="w-full pl-10 pr-4 py-3 border border-[rgba(197,161,72,0.3)] rounded-lg focus:outline-none focus:border-[var(--greek-blue)] focus:ring-1 focus:ring-[var(--greek-blue)]/30 transition-colors"
                    placeholder="••••••••"
                    required
                    minLength={10}
                    disabled={status === "loading"}
                  />
                </div>
              </div>

              <GlassButton
                type="submit"
                variant="gold"
                fullWidth
                disabled={status === "loading"}
              >
                {status === "loading" ? (
                  <>
                    <LoaderDots />
                    Mise à jour...
                  </>
                ) : (
                  "Mettre à jour le mot de passe"
                )}
              </GlassButton>
            </form>
          )}
        </div>
    </div>
  );
}
