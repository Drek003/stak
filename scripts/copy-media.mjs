// Copia las miniaturas y los GIF del dataset a public/media (180×180, © Gym visual).
//
//   npm run media -- [carpeta-del-dataset]
//
// Los archivos son propiedad de Gym visual y su uso depende de sus términos (ver NOTICE.md del
// dataset). Por eso public/media está en .gitignore: no se sube al repositorio. La app solo los
// muestra con NEXT_PUBLIC_EXERCISE_MEDIA=1.
import { copyFileSync, mkdirSync, readFileSync } from "node:fs";
import { join, resolve } from "node:path";

const dir = resolve(process.argv.slice(2).find((a) => !a.startsWith("--")) ?? "../exercises-dataset");
const records = JSON.parse(readFileSync(join(dir, "data/exercises.json"), "utf8"));

mkdirSync("public/media/img", { recursive: true });
mkdirSync("public/media/gif", { recursive: true });
let copied = 0;
for (const r of records) {
  copyFileSync(join(dir, r.image), `public/media/img/${r.id}.jpg`);
  copyFileSync(join(dir, r.gif_url), `public/media/gif/${r.id}.gif`);
  copied++;
}
console.log(`${copied} miniaturas y GIF copiados a public/media`);
