import { NextResponse, type NextRequest } from "next/server";
import { isSupabaseConfigured } from "@/lib/supabase/env";
import { supabaseServer } from "@/lib/supabase/server";

/** Vuelta de Apple/Google y de los enlaces de correo (flujo PKCE). */
export async function GET(request: NextRequest) {
  const { searchParams, origin } = new URL(request.url);
  const code = searchParams.get("code");
  const next = searchParams.get("next") ?? "/";
  // Solo rutas internas: evita redirecciones abiertas.
  const safeNext = /^\/(?![/\\])/.test(next) ? next : "/";

  if (isSupabaseConfigured && code) {
    const supabase = await supabaseServer();
    const { error } = await supabase.auth.exchangeCodeForSession(code);
    if (!error) return NextResponse.redirect(new URL(safeNext, origin));
  }
  return NextResponse.redirect(new URL("/iniciar-sesion?error=enlace", origin));
}
