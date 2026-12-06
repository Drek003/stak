import { createClient } from "@supabase/supabase-js";
import { describe, expect, it } from "vitest";
import { signInErrorMessage, signUpErrorMessage } from "./errors";

// Respuestas como las de Supabase Auth, sin salir a la red: comprueba que el código llega a `error.code`.
async function signUpFailing(status: number, errorCode: string) {
  const client = createClient("http://supabase.test", "clave-de-prueba", {
    auth: { persistSession: false, autoRefreshToken: false },
    global: {
      fetch: async () =>
        new Response(JSON.stringify({ code: status, error_code: errorCode, msg: "x" }), {
          status,
          headers: { "content-type": "application/json" },
        }),
    },
  });
  const { error } = await client.auth.signUp({ email: "ana@x.test", password: "solo-para-la-prueba" });
  return signUpErrorMessage(error?.code);
}

describe("mensajes de error al iniciar sesión", () => {
  it("distingue el correo sin confirmar; lo demás no dice qué falló", () => {
    expect(signInErrorMessage("email_not_confirmed")).toMatch(/Confirma tu correo/);
    expect(signInErrorMessage("invalid_credentials")).toBe("Correo o contraseña incorrectos.");
  });
});

describe("mensajes de error al crear la cuenta", () => {
  it("explica un correo que no puede recibir mensajes", async () => {
    expect(await signUpFailing(400, "email_address_invalid")).toMatch(/dirección real/);
  });

  it("explica el límite de correos", async () => {
    expect(await signUpFailing(429, "over_email_send_rate_limit")).toMatch(/en una hora/);
  });

  it("usa el mensaje genérico para lo demás, sin revelar si el correo existe (CA-M1-02)", async () => {
    expect(await signUpFailing(422, "user_already_exists")).toBe(signUpErrorMessage(undefined));
  });
});
