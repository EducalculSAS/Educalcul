// Ouvre un onglet vide de façon SYNCHRONE (avant tout await) pour éviter le
// bloqueur de popups de Safari mobile (voir handlePreview dans
// AdminCoursesClient/AdminExercisesClient/AdminQuizzesClient), puis y écrit
// immédiatement une page de chargement au lieu de laisser un onglet blanc le
// temps que l'aperçu (POST + génération) se termine.
export function openPreviewLoadingWindow(): Window | null {
  const win = window.open("", "_blank");
  if (win) {
    // Même thème que la page qui ouvre l'onglet (ce HTML n'a pas la feuille de style du site).
    const dark = document.documentElement.getAttribute("data-theme") === "dark";
    const c = dark
      ? { bg: "#0a1020", card: "#111a2c", text: "#e8ecf5", dot: "#8fa8e0", gold: "#c5a148" }
      : { bg: "#faf7f2", card: "#ffffff", text: "#0f1e3a", dot: "#0f1e3a", gold: "#c5a148" };
    // Réplique en HTML brut le loader du site (AppLoader) : logo qui pulse +
    // trois points rebondissants aux couleurs du thème.
    win.document.write(`<!doctype html>
<html lang="fr">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
<meta name="color-scheme" content="${dark ? "dark" : "light"}">
<meta name="theme-color" content="${c.bg}">
<title>Chargement de l'aperçu…</title>
<style>
  html, body { height: 100%; margin: 0; }
  body {
    display: flex; align-items: center; justify-content: center;
    background: ${c.bg};
    font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Arial, sans-serif;
  }
  .wrap {
    box-sizing: border-box; width: min(88vw, 420px); padding: 40px 28px; text-align: center; color: ${c.text};
    background: ${c.card}; border: 1px solid rgba(197,161,72,0.35); border-radius: 24px;
    box-shadow: 0 10px 30px rgba(15,30,58,0.12);
  }
  .logo {
    width: 88px; height: 88px; margin: 0 auto 20px; display: block;
    animation: pulse 1.6s ease-in-out infinite;
  }
  .dots { display: flex; gap: 8px; justify-content: center; }
  .dots span {
    width: 10px; height: 10px; border-radius: 50%;
    animation: bounce 0.9s infinite ease-in-out;
  }
  .dots span:nth-child(1) { background: ${c.dot}; animation-delay: 0ms; }
  .dots span:nth-child(2) { background: ${c.gold}; animation-delay: 150ms; }
  .dots span:nth-child(3) { background: ${c.dot}; animation-delay: 300ms; }
  @keyframes pulse { 0%,100% { opacity: 1; } 50% { opacity: .45; } }
  @keyframes bounce { 0%,80%,100% { transform: translateY(0); } 40% { transform: translateY(-8px); } }
  h1 { margin: 22px 0 6px; font: 700 clamp(22px, 6vw, 28px)/1.25 Cinzel, Georgia, serif; }
  p { margin: 0; font-size: 17px; line-height: 1.5; opacity: 0.75; }
  @media (prefers-reduced-motion: reduce) { .logo, .dots span { animation: none; } }
</style>
</head>
<body>
  <div class="wrap">
    <img class="logo" src="/logo.png" alt="Educalcul" />
    <div class="dots"><span></span><span></span><span></span></div>
    <h1>Préparation de l'aperçu</h1>
    <p>Encore un instant…</p>
  </div>
</body>
</html>`);
    win.document.close();
  }
  return win;
}

