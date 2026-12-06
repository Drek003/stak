import { describe, expect, it, vi } from "vitest";
import { sessionState } from "./session-state";

const network = new Error("fetch failed");
const options = (hasCopy: boolean, online = true) => ({ hasCopy, online, isNetworkError: (e: unknown) => e === network });
const answers = (userId: string | null, error: unknown = null) => async () => ({
  data: { session: userId ? { user: { id: userId } } : null },
  error,
});

describe("sessionState", () => {
  it("usa la sesión cuando la hay", async () => {
    expect(await sessionState(answers("ana"), options(true))).toEqual({ userId: "ana" });
  });

  it("sin red y con el token vencido deja seguir con la copia del dispositivo (CA-M5-02)", async () => {
    expect(await sessionState(answers(null, network), options(true))).toBe("device-copy");
  });

  it("no espera los reintentos de la librería si hay copia", async () => {
    vi.useFakeTimers();
    const result = sessionState(() => new Promise(() => {}), options(true, false));
    await vi.advanceTimersByTimeAsync(300);
    expect(await result).toBe("device-copy");
    vi.useRealTimers();
  });

  it("saca de la app si la sesión ya no existe o el servidor la rechaza", async () => {
    expect(await sessionState(answers(null), options(true))).toBe("signed-out");
    expect(await sessionState(answers(null, new Error("refresh token inválido")), options(true))).toBe("signed-out");
  });

  it("sin copia en el dispositivo no hay nada que mostrar sin sesión", async () => {
    expect(await sessionState(answers(null, network), options(false))).toBe("signed-out");
  });
});
