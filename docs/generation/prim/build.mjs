// Assemble verif.ts.txt (avec le code du site) dans le dossier de travail : node build.mjs <dossier>
import { build } from "rolldown";
import { fileURLToPath } from "node:url";

const ici = (p) => fileURLToPath(new URL(p, import.meta.url));
await build({
  input: ici("./verif.ts.txt"),
  platform: "node",
  moduleTypes: { ".txt": "ts" },
  resolve: { alias: { "@": ici("../../../src") }, modules: [ici("../../../node_modules")] },
  output: { file: `${process.argv[2]}/verif.mjs`, format: "esm" },
  logLevel: "silent",
});
