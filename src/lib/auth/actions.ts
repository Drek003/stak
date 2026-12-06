import { z } from "zod";
import { supabase } from "@/lib/supabase/client";
import { SUPABASE_KEY, SUPABASE_URL } from "@/lib/supabase/env";

export const emailSchema = z.email("Escribe un correo válido.");

export const credentialsSchema = z.object({
  email: emailSchema,
  password: z.string().min(8, "La contraseña debe tener al menos 8 caracteres."),
});
export type Credentials = z.infer<typeof credentialsSchema>;

export const callbackUrl = (next: string) =>
  `${window.location.origin}/auth/callback?next=${encodeURIComponent(next)}`;

// Con un proveedor sin activar, Supabase deja al usuario ante un JSON de error: se comprueba antes de salir.
async function isProviderEnabled(provider: string) {
  try {
    const response = await fetch(`${SUPABASE_URL}/auth/v1/settings`, { headers: { apikey: SUPABASE_KEY } });
    return !response.ok || (await response.json()).external?.[provider] !== false;
  } catch {
    return true; // Si la comprobación falla, se intenta el acceso igualmente.
  }
}

export async function signInWithProvider(provider: "apple" | "google", next = "/") {
  if (!(await isProviderEnabled(provider))) return { error: "disabled" as const };
  return supabase().auth.signInWithOAuth({ provider, options: { redirectTo: callbackUrl(next) } });
}
