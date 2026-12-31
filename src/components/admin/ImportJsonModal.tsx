"use client";

import { useState, useCallback, useRef } from "react";
import { Upload, Download, Sparkles } from "lucide-react";
import { downloadJSONTemplate } from "@/lib/jsonTemplates";
import GlassButton from "@/components/ui/GlassButton";
import GlassDialog from "@/components/ui/GlassDialog";

interface ImportJsonModalProps {
  onClose: () => void;
  onFileLoaded: (file: File) => void;
  label?: string;
  template?: object;
  templateFilename?: string;
}

const SectionTitle = ({ n, children }: { n: number; children: React.ReactNode }) => (
  <h4 className="text-xs font-bold text-[var(--greek-blue)] mb-3 flex items-center gap-2">
    <span className="w-5 h-5 rounded-full bg-[var(--greek-blue)] text-white flex items-center justify-center text-[10px] font-black">{n}</span>
    {children}
  </h4>
);

export default function ImportJsonModal({ onClose, onFileLoaded, label = "fichier", template, templateFilename }: ImportJsonModalProps) {
  const [dragging, setDragging] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleFile = useCallback((file: File) => {
    if (!/\.json$/i.test(file.name)) {
      alert("Le fichier doit être au format JSON.");
      return;
    }
    onFileLoaded(file);
    onClose();
  }, [onFileLoaded, onClose]);

  const handleDrop = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    setDragging(false);
    const file = e.dataTransfer.files[0];
    if (file) handleFile(file);
  }, [handleFile]);

  return (
    <GlassDialog title={`Importer un ${label}`} onClose={onClose}>
      <p className="text-sm text-gray-500">Créez votre contenu en JSON ou importez un fichier JSON</p>
          {/* Section 1: Télécharger le modèle */}
          {template && templateFilename && (
            <div className="p-6 border-b border-[rgba(197,161,72,0.25)]">
              <SectionTitle n={1}>Téléchargez le modèle</SectionTitle>
              <p className="text-sm text-gray-500 mb-3">
                Récupérez un fichier JSON vierge avec la structure attendue pour créer un {label} à la main.
              </p>
              <GlassButton
                size="sm"
                variant="outline"
                onClick={() => downloadJSONTemplate(template, templateFilename)}
                className="gap-2"
              >
                <Download size={16} aria-hidden="true" /> Télécharger le modèle JSON
              </GlassButton>
            </div>
          )}

          {/* Section 2: Remplir */}
          {template && templateFilename && (
            <div className="p-6 border-b border-[rgba(197,161,72,0.25)] bg-gray-50/50">
              <SectionTitle n={2}>Remplissez votre contenu</SectionTitle>
              <p className="text-sm text-gray-500 flex items-start gap-2">
                <Sparkles size={15} className="text-[var(--greek-gold)] flex-shrink-0 mt-0.5" aria-hidden="true" />
                Éditez le fichier téléchargé (titre, description, chapitres/questions...) en respectant le format JSON, puis enregistrez-le.
              </p>
            </div>
          )}

          {/* Section 3 (or 1): Importer */}
          <div className="p-6">
            {template && templateFilename && <SectionTitle n={3}>Importez votre fichier</SectionTitle>}
            <div
              onDragOver={(e) => { e.preventDefault(); setDragging(true); }}
              onDragLeave={() => setDragging(false)}
              onDrop={handleDrop}
              className={`border-2 border-dashed rounded-2xl p-10 flex flex-col items-center justify-center gap-4 transition-all ${
                dragging
                  ? "border-[var(--greek-blue)] bg-blue-50 scale-[1.01]"
                  : "border-[rgba(197,161,72,0.4)] hover:border-[var(--greek-blue)] hover:bg-gray-50"
              }`}
            >
              <div className={`w-16 h-16 rounded-2xl flex items-center justify-center transition-colors ${dragging ? "bg-[var(--greek-blue)]" : "bg-[var(--greek-blue)]/10"}`}>
                <Upload size={26} className={dragging ? "text-white" : "text-[var(--greek-blue)]"} aria-hidden="true" />
              </div>

              <div className="text-center">
                <p className="font-semibold text-gray-700 text-sm">
                  {dragging ? "Relâchez pour importer" : "Glissez votre fichier JSON ici"}
                </p>
                {!dragging && <p className="text-xs text-gray-400 mt-1">ou</p>}
              </div>

              {!dragging && (
                <>
                  <GlassButton size="sm" variant="navy" onClick={() => fileInputRef.current?.click()}>
                    Parcourir les fichiers
                  </GlassButton>
                  <input
                    ref={fileInputRef}
                    type="file"
                    accept=".json"
                    className="hidden"
                    onChange={(e) => {
                      const f = e.target.files?.[0];
                      if (f) handleFile(f);
                    }}
                  />
                </>
              )}

              <p className="text-xs text-gray-400">Fichiers .json uniquement</p>
            </div>

            {/* Ornament */}
            <div className="flex items-center justify-center gap-2 mt-4">
              <span className="text-[var(--greek-gold)] text-xs">✦</span>
              <span className="text-xs text-gray-400">Format JSON Educalcul (voir le modèle)</span>
              <span className="text-[var(--greek-gold)] text-xs">✦</span>
            </div>
          </div>
    </GlassDialog>
  );
}
