/**
 * Révélation progressive des démonstrations/preuves : l'IA écrit chaque
 * étape dans un <div class="course-step"> à l'intérieur d'un conteneur
 * <div class="course-steps">, et ce module ne montre les étapes qu'une par
 * une (bouton "Étape suivante"), plutôt que toute la démonstration d'un
 * coup — ça réduit la charge cognitive et laisse l'élève chercher la suite
 * avant de la voir.
 */
export function enhanceCourseSteps(
  root: ParentNode | null | undefined,
  /** Nombre d'étapes déjà découvertes (par démonstration, dans l'ordre de la page), pour les retrouver. */
  saved?: { read: (index: number) => number | undefined; write: (index: number, count: number) => void },
) {
  if (!root || typeof window === "undefined") return;

  root.querySelectorAll<HTMLElement>(".course-steps").forEach((container, position) => {
    if (container.dataset.enhanced) return;
    container.dataset.enhanced = "1";

    const steps = Array.from(
      container.querySelectorAll<HTMLElement>(":scope > .course-step"),
    );
    if (steps.length <= 1) return;

    let revealed = Math.min(Math.max(saved?.read(position) ?? 1, 1), steps.length);
    steps.forEach((step, i) => {
      if (i >= revealed) step.classList.add("course-step-hidden");
    });

    if (revealed >= steps.length) return;

    const button = document.createElement("button");
    button.type = "button";
    // Même « verre liquide » que GlassButton (variante navy) : le bouton est posé dans le HTML du cours, hors React.
    button.className = "course-step-reveal-btn liquid-glass-btn backdrop-blur-[32px] backdrop-saturate-[1.2]";
    button.dataset.variant = "navy";

    const updateButton = () => {
      button.textContent = `Étape suivante (${revealed + 1}/${steps.length})`;
    };
    updateButton();

    button.addEventListener("click", () => {
      if (revealed >= steps.length) return;
      steps[revealed].classList.remove("course-step-hidden");
      steps[revealed].classList.add("course-step-enter");
      revealed++;
      saved?.write(position, revealed);
      if (revealed >= steps.length) {
        button.remove();
      } else {
        updateButton();
        steps[revealed - 1].insertAdjacentElement("afterend", button);
      }
    });

    steps[revealed - 1].insertAdjacentElement("afterend", button);
  });
}
