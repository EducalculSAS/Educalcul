import { useState } from "react";
import { Eye, EyeOff, KeyRound, Loader2 } from "lucide-react";
import GlassButton from "@/components/ui/GlassButton";
import GlassDialog from "@/components/ui/GlassDialog";
import GlassIconButton from "@/components/ui/GlassIconButton";
import { validatePassword } from "@/lib/validation";
import { inputCls, labelCls } from "./formStyles";

/** Nouveau mot de passe d'un compte ; la fenêtre reste ouverte si le serveur refuse. */
export default function ResetPasswordDialog({ authId, name, onClose, onDone, onError }: {
  authId: string | null;
  name: string;
  onClose: () => void;
  onDone: () => void;
  onError: (message: string) => void;
}) {
  const [password, setPassword] = useState("");
  const [visible, setVisible] = useState(false);
  const [saving, setSaving] = useState(false);

  const apply = async () => {
    if (validatePassword(password)) return;
    setSaving(true);
    const res = await fetch("/api/admin/users", {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ auth_id: authId, password }),
    }).catch(() => null);
    setSaving(false);
    if (res?.ok) onDone();
    else onError((await res?.json().catch(() => null))?.error || "Le mot de passe n'a pas été modifié.");
  };

  return (
    <GlassDialog
      title="Nouveau mot de passe"
      onClose={onClose}
      footer={
        <>
          <GlassButton size="sm" variant="ghost" onClick={onClose}>Annuler</GlassButton>
          <GlassButton size="sm" variant="navy" disabled={!!validatePassword(password) || saving} onClick={apply}>
            {saving && <Loader2 size={14} className="animate-spin" />}<KeyRound size={14} /> Appliquer
          </GlassButton>
        </>
      }
    >
      <div className="space-y-4">
        <p className="text-sm text-gray-600">Définir un nouveau mot de passe pour <strong>{name}</strong>.</p>
        <div>
          <label className={labelCls}>Nouveau mot de passe *</label>
          <div className="relative">
            <input
              type={visible ? "text" : "password"}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className={inputCls + " font-mono pr-10"}
              placeholder="Minimum 10 caractères"
            />
            <span className="absolute right-2 top-1/2 -translate-y-1/2">
              <GlassIconButton
                icon={visible ? EyeOff : Eye}
                color="navy"
                size="sm"
                onClick={() => setVisible((v) => !v)}
                aria-label={visible ? "Masquer le mot de passe" : "Afficher le mot de passe"}
              />
            </span>
          </div>
        </div>
      </div>
    </GlassDialog>
  );
}
