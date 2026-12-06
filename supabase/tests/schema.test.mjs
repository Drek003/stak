// Aplica las migraciones en un Postgres en memoria (PGlite) con un `auth` simulado
// y comprueba la RLS y complete_onboarding. No sustituye probar en Supabase real.
import { readFileSync, readdirSync } from "node:fs";
import { PGlite } from "@electric-sql/pglite";
import { beforeAll, describe, expect, it } from "vitest";
import { PROGRAMS, suggestProgram } from "../../src/lib/domain/programs.ts";
import { lbToKg } from "../../src/lib/domain/units.ts";
import { onboardingPayload } from "../../src/lib/store/onboarding-payload.ts";

const dir = new URL("../migrations/", import.meta.url);
const ANA = "00000000-0000-0000-0000-00000000000a";
const BETO = "00000000-0000-0000-0000-00000000000b";
let db;

const SUPABASE_STUB = `
  create role anon nologin;
  create role authenticated nologin;
  create schema auth;
  create table auth.users (id uuid primary key, email text, raw_user_meta_data jsonb default '{}');
  create function auth.uid() returns uuid language sql stable
    as $$ select nullif(current_setting('test.uid', true), '')::uuid $$;
  grant usage on schema auth to authenticated, anon;
  grant usage on schema public to authenticated, anon;
  -- Como en Supabase: las tablas nuevas de public nacen con todos los privilegios.
  alter default privileges in schema public grant all on tables to anon, authenticated;
`;

async function asUser(uid, fn) {
  await db.exec(`set test.uid = '${uid}'; set role authenticated;`);
  try {
    return await fn();
  } finally {
    await db.exec("reset role; reset test.uid;");
  }
}

const rows = async (sql, params) => (await db.query(sql, params)).rows;

const payload = {
  units: "imperial", age: 24, height_cm: 175, weight_kg: 70.307, sex: "male",
  goal: "muscle", days_per_week: 6, level: "intermediate", place: "gym",
  session_minutes: 75, reminder_enabled: true, timezone: "America/Panama",
  program_id: "ppl", legal_version: "test",
};
const complete = () => db.query("select complete_onboarding($1)", [JSON.stringify(payload)]);

beforeAll(async () => {
  db = new PGlite();
  await db.exec(SUPABASE_STUB);
  for (const file of readdirSync(dir).sort()) {
    await db.exec(readFileSync(new URL(file, dir), "utf8"));
  }
  await db.query("insert into auth.users (id, email) values ($1, 'ana@x.test'), ($2, 'beto@x.test')", [ANA, BETO]);
});

describe("migraciones", () => {
  it("activan RLS en todas las tablas", async () => {
    const off = await rows(
      "select relname from pg_class where relnamespace = 'public'::regnamespace and relkind = 'r' and not relrowsecurity",
    );
    expect(off).toEqual([]);
  });

  it("no dejan privilegios que se salten la RLS", async () => {
    const extra = await rows(
      `select grantee, table_name, privilege_type from information_schema.role_table_grants
       where table_schema = 'public' and grantee in ('anon', 'authenticated')
         and (grantee = 'anon' or privilege_type in ('TRUNCATE', 'REFERENCES', 'TRIGGER'))`,
    );
    expect(extra).toEqual([]);
  });

  it("siembran los mismos programas que usa la app", async () => {
    const days = await rows("select program_id, routine_name from program_days order by program_id, weekday");
    const programs = await rows("select * from programs");
    expect(programs).toHaveLength(Object.keys(PROGRAMS).length);
    for (const p of programs) {
      const app = PROGRAMS[p.id];
      expect([p.name, p.level, p.days_per_week, p.weeks, p.description]).toEqual(
        [app.name, app.level, app.daysPerWeek, app.weeks, app.description],
      );
      expect(days.filter((d) => d.program_id === p.id).map((d) => d.routine_name)).toEqual(app.week);
    }
  });

  it("crean perfil y ajustes al registrarse", async () => {
    expect(await rows("select 1 from profiles")).toHaveLength(2);
    expect(await rows("select 1 from user_settings")).toHaveLength(2);
  });
});

describe("complete_onboarding", () => {
  it("deja perfil, peso, programa, ajustes y aceptación, sin duplicar (CA-M1-04)", async () => {
    await asUser(ANA, async () => {
      await complete();
      await complete();
      expect(await rows("select onboarding_completed_at is not null as ok from profiles")).toEqual([{ ok: true }]);
      expect(await rows("select 1 from body_weights")).toHaveLength(1);
      expect(await rows("select program_id from user_programs where active")).toEqual([{ program_id: "ppl" }]);
      expect(await rows("select reminder_enabled from user_settings")).toEqual([{ reminder_enabled: true }]);
      expect(await rows("select 1 from legal_acceptances")).toHaveLength(2);
    });
  });

  it("rechaza llamadas sin sesión", async () => {
    await db.exec("set role anon");
    await expect(complete()).rejects.toThrow(/permission denied/);
    await db.exec("reset role");
  });
});

// Lo que envía la app, con cada opción que ofrecen las pantallas y los extremos de los selectores.
describe("datos que envía la app", () => {
  const options = {
    units: ["imperial", "metric"], sex: ["male", "female", "other"],
    goal: ["muscle", "strength", "fat_loss", "maintain"], daysPerWeek: [3, 4, 5, 6, 7],
    level: ["beginner", "intermediate", "advanced"], place: ["gym", "basic_gym", "home"],
    sessionMinutes: [45, 60, 75, 90], reminderEnabled: [true, false],
    age: [13, 100], heightCm: [100, 250], weightKg: [lbToKg(51), lbToKg(700), 23, 318],
  };
  const pick = (i) => Object.fromEntries(Object.entries(options).map(([k, v]) => [k, v[i % v.length]]));
  // 60 casos recorren todas las opciones y todas las parejas objetivo × días.
  const cases = Array.from({ length: 60 }, (_, i) => pick(i));

  it("los acepta complete_onboarding", async () => {
    for (const [i, answers] of cases.entries()) {
      const uid = `00000000-0000-0000-0001-${String(i).padStart(12, "0")}`;
      await db.query("insert into auth.users (id) values ($1)", [uid]);
      const program = suggestProgram(answers.goal, answers.daysPerWeek);
      const body = onboardingPayload(answers, program.id, i % 2 ? new Date().toISOString() : null, "America/Panama");
      await asUser(uid, () => db.query("select complete_onboarding($1)", [JSON.stringify(body)]));
    }
    const done = await rows("select count(*)::int as n from profiles where user_id::text like '00000000-0000-0000-0001-%' and onboarding_completed_at is not null");
    expect(done).toEqual([{ n: cases.length }]);
  });
});

describe("aislamiento entre usuarios", () => {
  it("un usuario no ve ni escribe datos de otro", async () => {
    await asUser(BETO, async () => {
      expect(await rows("select 1 from body_weights")).toHaveLength(0);
      expect(await rows("select user_id from profiles")).toEqual([{ user_id: BETO }]);
      await expect(
        db.query("insert into body_weights (user_id, weight_kg) values ($1, 80)", [ANA]),
      ).rejects.toThrow(/row-level security/);
    });
  });

  it("no puede colgar filas propias de una sesión ajena ni escribir el catálogo", async () => {
    const [{ id }] = await rows(
      "insert into workout_sessions (user_id, routine_name, started_at, local_date) values ($1, 'Push', now(), current_date) returning id",
      [ANA],
    );
    const [{ id: exercise }] = await rows(
      "insert into exercises (source_id, name_en, muscle_group, equipment) values ('0025', 'bench', 'chest', 'barbell') returning id",
    );
    await asUser(BETO, async () => {
      await expect(
        db.query(
          "insert into session_exercises (user_id, session_id, exercise_id, position, rest_sec) values ($1, $2, $3, 1, 90)",
          [BETO, id, exercise],
        ),
      ).rejects.toThrow(/foreign key/);
      await expect(
        db.query("insert into exercises (source_id, name_en, muscle_group, equipment) values ('x', 'x', 'chest', 'barbell')"),
      ).rejects.toThrow(/row-level security/);
    });
  });

  it("solo permite un entreno en curso (CA-M5-07)", async () => {
    await expect(
      db.query(
        "insert into workout_sessions (user_id, routine_name, started_at, local_date) values ($1, 'Pull', now(), current_date)",
        [ANA],
      ),
    ).rejects.toThrow(/duplicate key/);
  });
});

describe("eliminar cuenta (CA-M2-03)", () => {
  it("borra en cascada, incluso un ejercicio propio usado en un entreno", async () => {
    await asUser(ANA, async () => {
      const [{ id: own }] = await rows(
        "insert into exercises (owner_id, name_es, muscle_group, equipment) values ($1, 'Mi curl', 'arms', 'dumbbell') returning id",
        [ANA],
      );
      await db.query(
        "insert into session_exercises (user_id, session_id, exercise_id, position, rest_sec) select $1, id, $2, 1, 90 from workout_sessions",
        [ANA, own],
      );
    });
    await db.query("delete from auth.users where id = $1", [ANA]);
    for (const table of ["profiles", "user_settings", "body_weights", "user_programs", "workout_sessions", "session_exercises", "legal_acceptances"]) {
      expect(await rows(`select 1 from ${table} where user_id = $1`, [ANA])).toHaveLength(0);
    }
    expect(await rows("select 1 from exercises where owner_id = $1", [ANA])).toHaveLength(0);
  });
});
