import { createServerClient } from "@supabase/ssr";
import { NextResponse, type NextRequest } from "next/server";
import { isSupabaseConfigured, SUPABASE_KEY, SUPABASE_URL } from "@/lib/supabase/env";

// Rutas que se pueden ver sin sesión.
const PUBLIC = ["/bienvenida", "/iniciar-sesion", "/legal", "/onboarding", "/auth"];
// Con sesión no tiene sentido volver a estas.
const GUEST_ONLY = ["/bienvenida", "/iniciar-sesion"];

const matches = (path: string, list: string[]) =>
  list.some((p) => path === p || path.startsWith(`${p}/`));

/** Refresca la sesión y aplica las guardas de ruta (RF-M1-12). */
export async function middleware(request: NextRequest) {
  // En modo local las guardas viven en el cliente (src/app/(app)/layout.tsx).
  if (!isSupabaseConfigured) return NextResponse.next();

  let response = NextResponse.next({ request });
  const supabase = createServerClient(SUPABASE_URL, SUPABASE_KEY, {
    cookies: {
      getAll: () => request.cookies.getAll(),
      setAll: (list) => {
        for (const { name, value } of list) request.cookies.set(name, value);
        response = NextResponse.next({ request });
        for (const { name, value, options } of list) response.cookies.set(name, value, options);
      },
    },
  });
  const { data } = await supabase.auth.getUser();
  const path = request.nextUrl.pathname;

  const target = !data.user && !matches(path, PUBLIC)
    ? "/bienvenida"
    : data.user && matches(path, GUEST_ONLY)
      ? "/"
      : null;
  if (!target) return response;

  const redirect = NextResponse.redirect(new URL(target, request.url));
  for (const cookie of response.cookies.getAll()) redirect.cookies.set(cookie);
  return redirect;
}

export const config = {
  matcher: ["/((?!_next/static|_next/image|manifest.webmanifest|icon|apple-icon|sw\\.js|data/|media/|muscles/|.*\\.(?:png|svg|ico)$).*)"],
};
