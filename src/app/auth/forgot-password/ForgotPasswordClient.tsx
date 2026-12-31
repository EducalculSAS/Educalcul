"use client";

import Emblem3D from "@/components/Emblem3D";
import { useState } from "react";
import LoaderDots from "@/components/LoaderDots";
import { Mail, ArrowLeft, AlertCircle } from "lucide-react";
import GlassButton from "@/components/ui/GlassButton";

export default function ForgotPassword() {
  const [email, setEmail] = useState("");
  const [status, setStatus] = useState<
    "idle" | "loading" | "success" | "error"
  >("idle");
  const [message, setMessage] = useState("");

  const handleSubmit = async (e?: React.FormEvent) => {
    e?.preventDefault();
    setStatus("loading");
    setMessage("");

    try {
      const res = await fetch("/api/auth/forgot-password", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email: email.trim() }),
      });

      const data = await res.json();

      if (!res.ok) {
        setStatus("error");
        setMessage(data.error || "La demande a échoué. Réessayez.");
        return;
      }

      setStatus("success");
      setMessage("Si ce compte existe, un e-mail vient d'être envoyé. Pour un élève sans adresse e-mail, il arrive chez son parent.");
    } catch {
      setStatus("error");
      setMessage("Une erreur de connexion est survenue. Veuillez réessayer.");
    }
  };

  return (
    <div className="w-full max-w-md">
        <div className="bg-white rounded-[20px] shadow-sm border border-[rgba(197,161,72,0.25)] p-8 w-full">
          <div className="text-center mb-8">
            <h1 className="font-[family-name:var(--font-display)] font-bold text-[var(--greek-blue)] text-2xl mb-2">
              Mot de passe oublié ?
            </h1>
            <p className="text-gray-600 text-sm">
              Entrez votre adresse e-mail, ou le pseudo de l&apos;élève, pour recevoir un lien de
              réinitialisation.
            </p>
            <p className="text-gray-500 text-xs mt-2">
              Élève sans adresse e-mail : le lien est envoyé à son parent.
            </p>
          </div>

          {status === "success" ? (
            <div className="text-center animate-fade-bounce">
              <Emblem3D kind="mail" size={80} className="mx-auto mb-4" />
              <p className="text-gray-800 mb-6">{message}</p>
              <GlassButton href="/auth/connexion" variant="gold" fullWidth>
                Retour à la connexion
              </GlassButton>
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
                  htmlFor="email"
                  className="block text-[var(--greek-blue)] font-bold mb-2 text-sm"
                >
                  Adresse e-mail ou pseudo
                </label>
                <div className="relative">
                  <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                    <Mail className="h-5 w-5 text-gray-400" />
                  </div>
                  <input
                    type="text"
                    autoComplete="username"
                    autoCapitalize="none"
                    id="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    className="w-full pl-10 pr-4 py-3 border border-[rgba(197,161,72,0.3)] rounded-lg focus:outline-none focus:border-[var(--greek-blue)] focus:ring-1 focus:ring-[var(--greek-blue)]/30 transition-colors"
                    placeholder="votre@email.com ou pseudo"
                    required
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
                    Envoi en cours...
                  </>
                ) : (
                  "Envoyer le lien"
                )}
              </GlassButton>

              <div className="text-center mt-4">
                <GlassButton href="/auth/connexion" variant="ghost" size="sm">
                  <ArrowLeft className="w-4 h-4" /> Retour à la connexion
                </GlassButton>
              </div>
            </form>
          )}
        </div>
    </div>
  );
}
