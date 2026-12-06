// Importa exercises-dataset (solo texto: sin imágenes ni GIF hasta resolver P-23).
//
//   npm run catalog -- [carpeta-del-dataset]              valida y genera data/generated/exercises.json
//   npm run catalog -- [carpeta-del-dataset] --upload     además lo carga en Supabase
//
// --upload necesita NEXT_PUBLIC_SUPABASE_URL y SUPABASE_SERVICE_ROLE_KEY en el entorno.
import { execFileSync } from "node:child_process";
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { join, resolve } from "node:path";
import Ajv2020 from "ajv/dist/2020.js";
import addFormats from "ajv-formats";
import { alternatives, staticCatalog, transform } from "./lib/catalog.mjs";

const args = process.argv.slice(2);
const upload = args.includes("--upload");
const dir = resolve(args.find((a) => !a.startsWith("--")) ?? "../exercises-dataset");

const read = (path) => JSON.parse(readFileSync(join(dir, path), "utf8"));
const commit = execFileSync("git", ["-C", dir, "rev-parse", "HEAD"], { encoding: "utf8" }).trim();

// Si un registro falla, no se escribe nada.
const ajv = new Ajv2020({ allErrors: false, strict: false });
addFormats(ajv);
const validate = ajv.compile(read("data/exercises.schema.json"));
const raw = read("data/exercises.json");
if (!validate(raw)) {
  console.error("El dataset no cumple el esquema:", validate.errors);
  process.exit(1);
}

const exercises = raw.map(transform);
const alts = alternatives(exercises);

mkdirSync("data/generated", { recursive: true });
writeFileSync(
  "data/generated/exercises.json",
  JSON.stringify({ commit, exercises: exercises.map((e) => ({ ...e, alternatives: alts.get(e.source_id) })) }),
);
console.log(`${exercises.length} ejercicios válidos (commit ${commit.slice(0, 7)}) → data/generated/exercises.json`);

// Catálogo que usa la app (datos MIT; sin imágenes ni GIF, P-23).
const namesEs = JSON.parse(readFileSync(new URL("./data-names-es.json", import.meta.url), "utf8"));
const { list, steps } = staticCatalog(exercises, alts, namesEs);
mkdirSync("public/data", { recursive: true });
writeFileSync("public/data/catalog.json", JSON.stringify(list));
writeFileSync("public/data/steps.json", JSON.stringify(steps));
writeFileSync("public/data/LICENSE.txt", `exercises-dataset (commit ${commit})

${readFileSync(join(dir, "LICENSE"), "utf8")}`);

if (upload) await uploadToSupabase();

async function uploadToSupabase() {
  const { NEXT_PUBLIC_SUPABASE_URL: url, SUPABASE_SERVICE_ROLE_KEY: key } = process.env;
  if (!url || !key) {
    console.error("Faltan NEXT_PUBLIC_SUPABASE_URL o SUPABASE_SERVICE_ROLE_KEY.");
    process.exit(1);
  }
  const { createClient } = await import("@supabase/supabase-js");
  const db = createClient(url, key, { auth: { persistSession: false } });
  const ok = ({ data, error }) => {
    if (error) throw error;
    return data;
  };
  const chunks = (list, size = 200) =>
    Array.from({ length: Math.ceil(list.length / size) }, (_, i) => list.slice(i * size, (i + 1) * size));

  // 1. Upsert por source_id. No se envía name_es para no pisar las traducciones ya hechas.
  const ids = new Map();
  for (const batch of chunks(exercises)) {
    const records = batch.map((e) => {
      const row = { ...e, archived_at: null };
      delete row.secondary_muscles;
      delete row.steps_es;
      delete row.name_es;
      delete row.gear; // Solo lo usa el catálogo de la app.
      return row;
    });
    for (const row of ok(await db.from("exercises").upsert(records, { onConflict: "source_id" }).select("id, source_id"))) {
      ids.set(row.source_id, row.id);
    }
  }

  // 2. Hijos: se reemplazan por lote, así el script se puede volver a correr.
  for (const batch of chunks(exercises, 100)) {
    const batchIds = batch.map((e) => ids.get(e.source_id));
    for (const table of ["exercise_muscles", "exercise_steps", "exercise_alternatives"]) {
      ok(await db.from(table).delete().in("exercise_id", batchIds));
    }
    ok(await db.from("exercise_muscles").insert(batch.flatMap((e) => [
      { exercise_id: ids.get(e.source_id), muscle: e.target, role: "primary" },
      ...e.secondary_muscles.map((muscle) => ({ exercise_id: ids.get(e.source_id), muscle, role: "secondary" })),
    ])));
    ok(await db.from("exercise_steps").insert(batch.flatMap((e) =>
      e.steps_es.map((body, i) => ({ exercise_id: ids.get(e.source_id), lang: "es", position: i + 1, body })),
    )));
    ok(await db.from("exercise_alternatives").insert(batch.flatMap((e) =>
      alts.get(e.source_id).map((alt, i) => ({
        exercise_id: ids.get(e.source_id), alternative_id: ids.get(alt), position: i + 1,
      })),
    )));
  }

  // 3. Lo que el dataset retire se archiva, nunca se borra (RN-15).
  // La API devuelve como mucho 1000 filas por petición: se leen por páginas.
  const current = [];
  for (let from = 0, page; page?.length !== 0; from += page.length) {
    page = ok(await db.from("exercises").select("source_id").is("owner_id", null).is("archived_at", null)
      .order("source_id").range(from, from + 999));
    current.push(...page);
  }
  const retired = current.map((r) => r.source_id).filter((id) => !ids.has(id));
  for (const batch of chunks(retired)) {
    ok(await db.from("exercises").update({ archived_at: new Date().toISOString() }).in("source_id", batch));
  }

  ok(await db.from("catalog_imports").insert({ commit_hash: commit, exercise_count: exercises.length }));
  console.log(`Cargados ${ids.size} ejercicios; archivados ${retired.length}.`);
}
