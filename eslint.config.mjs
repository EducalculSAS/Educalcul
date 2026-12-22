import { defineConfig, globalIgnores } from "eslint/config";
import nextVitals from "eslint-config-next/core-web-vitals";
import nextTs from "eslint-config-next/typescript";

const eslintConfig = defineConfig([
  ...nextVitals,
  ...nextTs,
  {
    rules: {
      // `const { motDePasse, ...sansMotDePasse } = x` est la façon d'écrire « tous les champs sauf celui-là » ;
      // un nom qui commence par _ est un paramètre ou une erreur volontairement ignoré.
      "@typescript-eslint/no-unused-vars": ["warn", { argsIgnorePattern: "^_", varsIgnorePattern: "^_", caughtErrors: "none", ignoreRestSiblings: true }],
      // `let { a, b } = await req.json()` où seul `b` est réaffecté : on ne signale que si TOUT est constant.
      "prefer-const": ["error", { destructuring: "all" }],
      // Règle du compilateur React (non utilisé ici). Ses cas sont presque tous légitimes dans ce projet : drapeau « monté »
      // contre le décalage d'hydratation, détection d'API du navigateur (window, reconnaissance vocale), chargements de
      // données et remises à zéro quand une propriété change. Les autres règles du compilateur (pureté, refs, composants
      // créés pendant l'affichage, accès avant déclaration) restent actives et sont respectées.
      "react-hooks/set-state-in-effect": "off",
      // `any` interdit partout : pour du contenu JSON libre on utilise `unknown` + un contrôle, ou un vrai type (src/types, interfaces locales).
      "@typescript-eslint/no-explicit-any": "error",
      // Pas de journaux de débogage oubliés : console.info / warn / error restent permis (journaux d'exploitation sur Vercel).
      "no-console": ["error", { allow: ["info", "warn", "error"] }],
      "eqeqeq": ["error", "always", { null: "ignore" }],
      "no-debugger": "error",
      "no-var": "error",
      // `useReducedMotion` donne une valeur différente sur le serveur et dans le navigateur : erreur d'hydratation React #418
      // chez tout visiteur qui réduit les animations. On passe par le hook qui attend le montage.
      "no-restricted-imports": ["error", { paths: [
        { name: "framer-motion", importNames: ["useReducedMotion"], message: "Utiliser useSafeReducedMotion (src/lib/useSafeReducedMotion.ts) : useReducedMotion casse l'hydratation." },
        { name: "motion/react", importNames: ["useReducedMotion"], message: "Utiliser useSafeReducedMotion (src/lib/useSafeReducedMotion.ts) : useReducedMotion casse l'hydratation." },
      ] }],
    },
  },
  { files: ["src/lib/useSafeReducedMotion.ts"], rules: { "no-restricted-imports": "off" } },
  // Les scripts en ligne de commande (import, sauvegarde, remplissage) affichent leur progression : console.log y est normal.
  { files: ["scripts/**"], rules: { "no-console": "off" } },
  // Override default ignores of eslint-config-next.
  globalIgnores([
    // Default ignores of eslint-config-next:
    ".next/**",
    "out/**",
    "build/**",
    "next-env.d.ts",
    // Fichier copié depuis node_modules (scripts/copy-maplibre-worker.cjs), minifié : pas du code du projet.
    "public/maplibre-gl-worker.mjs",
    "scripts/**/*.cjs",
    // Moteur de verre liquide copié tel quel (MIT), voir son README.
    "src/components/liquid-glass/**",
  ]),
]);

export default eslintConfig;
