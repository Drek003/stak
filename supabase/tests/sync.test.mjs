// Ida y vuelta de la sincronización: lo que la app envía con sync_push vuelve igual con sync_pull.
import { readFileSync, readdirSync } from "node:fs";
import { PGlite } from "@electric-sql/pglite";
import { beforeAll, describe, expect, it, vi } from "vitest";

// Sin IndexedDB en Node: el almacén vive solo en memoria.
vi.mock("idb-keyval", () => ({ get: async () => undefined, set: async () => {}, del: async () => {} }));

import {
  activateProgram, addRoutinesToProgram, deactivateProgram, deleteMeasurement, deleteProgram, saveProgram, deleteSession, deleteWeight, saveExercise, saveMeasurement,
  saveNote, saveRoutine, saveSession, saveWeight, updateProfile, updateSettings,
} from "../../src/lib/data/actions.ts";
import { newId } from "../../src/lib/data/id.ts";
import { useStore } from "../../src/lib/data/store.ts";
import { buildChanges, normalizePulled } from "../../src/lib/data/sync-payload.ts";
import { programRoutines } from "../../src/lib/domain/templates.ts";
import { toCm, toKg } from "../../src/lib/domain/units.ts";
import { startSession } from "../../src/lib/domain/workout.ts";
import { onboardingPayload } from "../../src/lib/store/onboarding-payload.ts";

const ANA = "00000000-0000-0000-0000-00000000000a";
const BETO = "00000000-0000-0000-0000-00000000000b";
const dir = new URL("../migrations/", import.meta.url);
let db;
let own;

const STUB = `
  create role anon nologin;
  create role authenticated nologin;
  create schema auth;
  create table auth.users (id uuid primary key, email text, raw_user_meta_data jsonb default '{}');
  create function auth.uid() returns uuid language sql stable
    as $$ select nullif(current_setting('test.uid', true), '')::uuid $$;
  grant usage on schema auth to authenticated, anon;
  grant usage on schema public to authenticated, anon;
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
const pull = (uid) =>
  asUser(uid, async () => {
    const [{ data }] = await rows("select sync_pull() as data");
    return data && normalizePulled(data);
  });

/** Envía lo pendiente del almacén como hace la app. */
async function push(uid = ANA) {
  const { data, dirty } = useStore.getState();
  const changes = buildChanges(data, Object.keys(dirty));
  await asUser(uid, () => db.query("select sync_push($1)", [JSON.stringify(changes)]));
  useStore.setState({ dirty: {} });
  return changes;
}

// El orden de las listas no forma parte del contrato.
const sorted = (data) => ({
  ...data,
  exercises: [...data.exercises].sort((a, b) => a.id.localeCompare(b.id)),
  programs: [...data.programs].sort((a, b) => a.id.localeCompare(b.id)),
  routines: [...data.routines].sort((a, b) => a.id.localeCompare(b.id)),
  sessions: [...data.sessions].sort((a, b) => a.id.localeCompare(b.id)),
  weights: [...data.weights].sort((a, b) => a.id.localeCompare(b.id)),
  measurements: [...data.measurements].sort((a, b) => a.id.localeCompare(b.id)),
});

const expectServerToMatch = async () => expect(sorted(await pull(ANA))).toEqual(sorted(useStore.getState().data));

const answers = {
  units: "imperial", sex: "male", goal: "muscle", daysPerWeek: 6, level: "intermediate", place: "gym",
  sessionMinutes: 75, age: 24, heightCm: 175, weightKg: 70.307, reminderEnabled: false,
};

beforeAll(async () => {
  db = new PGlite();
  await db.exec(STUB);
  for (const file of readdirSync(dir).sort()) await db.exec(readFileSync(new URL(file, dir), "utf8"));
  const catalog = readFileSync(new URL("../../public/data/catalog.json", import.meta.url), "utf8");
  await db.query(
    `insert into exercises (source_id, name_en, muscle_group, equipment, tracking_type)
     select key, name, "group"::muscle_group_t, equipment::equipment_t, tracking::tracking_t
     from jsonb_to_recordset($1) as c(key text, name text, "group" text, equipment text, tracking text)`,
    [catalog],
  );
  await db.query("insert into auth.users (id, email) values ($1, 'ana@x.test'), ($2, 'beto@x.test')", [ANA, BETO]);
});

describe("sincronización", () => {
  it("sin onboarding no hay nada que traer", async () => {
    expect(await pull(ANA)).toBeNull();
  });

  it("trae lo que deja el onboarding, con fechas en el formato de la app", async () => {
    const body = onboardingPayload(answers, "ppl", null, "America/Panama");
    await asUser(ANA, () => db.query("select complete_onboarding($1)", [JSON.stringify(body)]));
    const data = await pull(ANA);
    expect(data.profile).toMatchObject({ heightCm: 175, goal: "muscle", daysPerWeek: 6 });
    expect(data.settings).toMatchObject({ units: "imperial", lengthUnit: "cm", reminderTime: "06:00" });
    expect(data.program.programId).toBe("ppl");
    expect(data.weights[0].weightKg).toBe(70.307);
    expect(data.profile.createdAt).toMatch(/Z$/);
    useStore.setState({ owner: ANA, data, dirty: {}, workout: null });
  });

  it("guarda rutinas, entreno, ejercicio propio, notas, peso, medidas y ajustes", async () => {
    const data = () => useStore.getState().data;
    for (const routine of programRoutines("ppl", data().profile)) saveRoutine(routine);

    const own = { id: newId(), name: "Curl en poste", group: "arms", equipment: "other", tracking: "weight_reps", archivedAt: null };
    saveExercise(own);
    saveNote(own.id, "Codos pegados");
    saveNote("0025", "Banco a 30°");

    const [push1] = data().routines;
    saveRoutine({ ...push1, name: "Push pesado", exercises: [...push1.exercises, { id: newId(), exercise: own.id, sets: 3, repsMin: 8, repsMax: 12, restSec: 60 }] });

    const session = startSession({ routine: data().routines.find((r) => r.id === push1.id), history: [], trackingOf: () => "weight_reps", now: "2026-12-04T12:00:00.000Z", localDate: "2026-12-04" });
    session.exercises[0].sets[0] = { ...session.exercises[0].sets[0], weightKg: toKg(185, "imperial"), reps: 8, completed: true };
    session.endedAt = "2026-12-04T13:18:00.000Z";
    session.effort = 3;
    saveSession(session);

    saveWeight({ id: newId(), weightKg: toKg(155.4, "imperial"), measuredAt: "2026-12-05T11:12:00.000Z", fasted: true });
    for (const type of ["chest", "neck", "biceps_l", "biceps_r", "forearm_l", "forearm_r", "thigh_l", "thigh_r", "calf_l", "calf_r"]) {
      saveMeasurement({ id: newId(), type, valueCm: toCm(40.5, "in"), date: "2026-12-05" });
    }
    updateSettings({ lengthUnit: "in", units: "metric", defaultRestSec: 120, reminderTime: "18:30", weekStart: "sunday" });
    updateProfile({ weightGoalKg: toKg(170, "imperial"), goal: "strength" });

    await push();
    await expectServerToMatch();
  });

  it("repetir el envío no duplica nada (CA-M5-02)", async () => {
    const before = await pull(ANA);
    const { data } = useStore.getState();
    const keys = [
      ...data.routines.map((r) => `routine:${r.id}`), ...data.sessions.map((s) => `session:${s.id}`),
      ...data.weights.map((w) => `weight:${w.id}`), "program", "profile", "settings",
    ];
    useStore.setState({ dirty: Object.fromEntries(keys.map((k, i) => [k, i])) });
    await push();
    await push();
    expect(await pull(ANA)).toEqual(before);
  });

  it("edita y borra registros", async () => {
    const { sessions, weights, measurements } = useStore.getState().data;
    saveSession({ ...sessions[0], effort: 5, exercises: sessions[0].exercises.slice(0, 1) });
    deleteWeight(weights[0].id);
    deleteMeasurement(measurements[0].id);
    saveNote("0025", "");
    await push();
    await expectServerToMatch();
    deleteSession(sessions[0].id);
    await push();
    expect((await pull(ANA)).sessions).toEqual([]);
  });

  it("cambiar de programa deja uno activo y archiva las rutinas anteriores (CA-M4-01)", async () => {
    activateProgram("upper-lower");
    await push();
    await expectServerToMatch();
    expect(await rows("select program_id from user_programs where user_id = $1 and active", [ANA])).toEqual([{ program_id: "upper-lower" }]);
  });

  it("crea un programa propio con sus rutinas y lo activa", async () => {
    const program = { id: newId(), name: "Mi bloque", weeks: 6, createdAt: "2026-12-06T10:00:00.000Z", archivedAt: null };
    saveProgram(program);
    const [template] = programRoutines("full-body", useStore.getState().data.profile);
    saveRoutine({ ...template, id: newId(), name: "Día A", programId: program.id, weekdays: [2, 4] });
    activateProgram(program.id);
    await push();
    await expectServerToMatch();
    expect(await rows("select program_id from user_programs where user_id = $1 and active", [ANA])).toEqual([{ program_id: program.id }]);
    // Activar uno propio no archiva sus rutinas ni copia otras.
    expect(useStore.getState().data.routines.filter((r) => r.programId === program.id && !r.archivedAt)).toHaveLength(1);
    own = program;
  });

  it("dejar el programa sin elegir otro lo desactiva en el servidor", async () => {
    deactivateProgram();
    expect(useStore.getState().data.program).toBeNull();
    await push();
    expect(await rows("select 1 from user_programs where user_id = $1 and active", [ANA])).toEqual([]);
    expect((await pull(ANA)).program).toBeNull();
    await expectServerToMatch();
    // Las rutinas del programa propio se conservan dentro de él.
    expect(useStore.getState().data.routines.filter((r) => r.programId === own.id && !r.archivedAt)).toHaveLength(1);
  });

  it("al desactivar uno del catálogo, sus rutinas pasan a ser propias", async () => {
    activateProgram("full-body");
    await push();
    deactivateProgram();
    await push();
    const { routines } = useStore.getState().data;
    expect(routines.filter((r) => r.programId === "full-body")).toEqual([]);
    expect(routines.filter((r) => r.name === "Full" && !r.programId && !r.archivedAt)).toHaveLength(1);
    await expectServerToMatch();
  });

  it("agregar rutinas ya creadas a un programa las copia: las originales se quedan donde estaban", async () => {
    const second = { id: newId(), name: "Segundo", weeks: 4, createdAt: "2026-12-06T11:00:00.000Z", archivedAt: null };
    saveProgram(second);
    const routines = () => useStore.getState().data.routines.filter((r) => !r.archivedAt);
    const loose = routines().find((r) => r.name === "Full" && !r.programId);
    const inFirst = routines().find((r) => r.programId === own.id);
    addRoutinesToProgram(second.id, [loose.id, inFirst.id, "no-existe"]);

    const inSecond = routines().filter((r) => r.programId === second.id);
    expect(inSecond.map((r) => r.name).sort()).toEqual(["Día A", "Full"]);
    for (const original of [loose, inFirst]) {
      const copy = inSecond.find((r) => r.name === original.name);
      expect(copy.id).not.toBe(original.id);
      expect(copy.exercises.map((e) => e.exercise)).toEqual(original.exercises.map((e) => e.exercise));
      expect(copy.exercises.some((e) => original.exercises.some((x) => x.id === e.id))).toBe(false);
    }
    // Las originales no se tocan: la suelta sigue suelta y la otra sigue en su programa.
    expect(routines().find((r) => r.id === loose.id).programId).toBeNull();
    expect(routines().find((r) => r.id === inFirst.id).programId).toBe(own.id);
    await push();
    await expectServerToMatch();
  });

  it("eliminar un programa propio lo archiva con sus rutinas", async () => {
    activateProgram(own.id);
    deleteProgram(own.id);
    await push();
    const data = useStore.getState().data;
    expect(data.program).toBeNull();
    expect(data.routines.filter((r) => r.programId === own.id && !r.archivedAt)).toEqual([]);
    await expectServerToMatch();
  });

  it("los programas propios son de su dueño", async () => {
    // Ni verlos, ni pisarlos, ni tocar los del catálogo.
    expect((await asUser(BETO, () => rows("select id from programs where owner_id is not null")))).toEqual([]);
    for (const stolen of [{ ...own, name: "robado" }, { id: "ppl", name: "robado", weeks: 1, createdAt: own.createdAt, archivedAt: null }]) {
      await expect(asUser(BETO, () => db.query("select sync_push($1)", [JSON.stringify({ programs: [stolen] })]))).rejects.toThrow();
    }
    expect(await rows("select 1 from programs where name = 'robado'")).toEqual([]);
    expect(await rows("select name from programs where id = $1", [own.id])).toEqual([{ name: "Mi bloque" }]);
    await expect(
      asUser(BETO, () => db.query("insert into programs (id, owner_id, name, weeks) values ('x', $1, 'ajeno', 4)", [ANA])),
    ).rejects.toThrow();
  });

  it("otra persona no recibe ni puede pisar estos datos", async () => {
    expect(await pull(BETO)).toBeNull();
    const [routine] = useStore.getState().data.routines;
    await expect(
      asUser(BETO, () => db.query("select sync_push($1)", [JSON.stringify({ routines: [{ ...routine, name: "robada" }] })])),
    ).rejects.toThrow();
    expect(await rows("select 1 from routines where name = 'robada'")).toEqual([]);
  });
});

describe("eliminar mi cuenta (RF-M2-10)", () => {
  it("no está disponible sin sesión", async () => {
    await db.exec("set role anon");
    await expect(db.query("select delete_own_account()")).rejects.toThrow(/permission denied/);
    await db.exec("reset role");
  });

  it("borra solo a quien la llama, con todo lo suyo", async () => {
    await asUser(ANA, () => db.query("select delete_own_account()"));
    expect(await rows("select id from auth.users")).toEqual([{ id: BETO }]);
    for (const table of ["profiles", "routines", "workout_sessions", "body_weights", "body_measurements", "exercise_notes"]) {
      expect(await rows(`select 1 from ${table} where user_id = $1`, [ANA])).toEqual([]);
    }
    expect(await rows("select 1 from exercises where owner_id is not null")).toEqual([]);
  });
});
