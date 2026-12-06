// Servidor de desarrollo en modo local: sin Supabase, los datos viven solo en el navegador.
// Úsalo para probar pantallas sin iniciar sesión ni tocar la base real: `npm run dev:local`.
import { spawn } from "node:child_process";

const port = process.argv[2] ?? "3000";
const child = spawn("npx", ["next", "dev", "-p", port], {
  stdio: "inherit",
  shell: true,
  env: { ...process.env, NEXT_PUBLIC_SUPABASE_URL: "", NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY: "" },
});
child.on("exit", (code) => process.exit(code ?? 0));
