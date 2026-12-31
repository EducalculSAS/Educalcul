import { useEffect } from "react";
import { postJson, useLeaveSave } from "@/components/viewers/useLeaveSave";
import type { StudyKind } from "@/lib/studyTime";

/** Signale le contenu ouvert toutes les 30 s tant que l'onglet est visible (le serveur mesure la durée). */
export function useStudyTime(kind: StudyKind, contentId: string | number | undefined) {
  const itemId = parseInt(String(contentId), 10); // « preview », « demo » : rien ; « 12~v » compte pour le contenu 12.
  const ping = (start: boolean) => {
    if (itemId > 0) postJson("/api/child/study-time", { kind, itemId, start }).catch(() => {});
  };
  useEffect(() => {
    ping(true);
    const timer = setInterval(() => { if (document.visibilityState === "visible") ping(false); }, 30_000);
    return () => clearInterval(timer);
  // eslint-disable-next-line react-hooks/exhaustive-deps -- un nouveau contenu relance le comptage
  }, [kind, itemId]);
  useLeaveSave(() => ping(false), () => ping(true));
}
