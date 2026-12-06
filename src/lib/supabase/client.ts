import { createBrowserClient } from "@supabase/ssr";
import { SUPABASE_KEY, SUPABASE_URL } from "./env";

// createBrowserClient reutiliza una única instancia en el navegador.
export const supabase = () => createBrowserClient(SUPABASE_URL, SUPABASE_KEY);
