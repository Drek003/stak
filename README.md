# Stak

PWA para planificar y registrar entrenamientos. Next.js 15, TypeScript, Tailwind CSS, Radix y Supabase.
Los requerimientos y el diseño están en la raíz del repositorio. La guía de pruebas manuales está en [PRUEBAS.md](PRUEBAS.md).

## Arrancar

```bash
npm install
npm run dev
```

Con `.env.local` completo la app funciona **con cuenta** (Supabase). Sin esas variables arranca en **modo local**: no hay cuentas y los datos viven solo en el navegador.

| Comando | Qué hace |
| --- | --- |
| `npm test` | Reglas de negocio, sesión y sincronización, mapeos del catálogo y migraciones (en un Postgres en memoria) |
| `npm run typecheck` / `npm run lint` | Tipos y estilo |
| `npm run build` / `npm start` | Build de producción (incluye el service worker) y servidor |
| `npm run catalog` | Valida `../exercises-dataset` y genera `data/generated/exercises.json` |
| `npm run media` | Copia las miniaturas y GIF del dataset a `public/media` (ya versionados; sirve para actualizarlos) |

## Cómo guarda los datos

- El dispositivo es la fuente principal: todo se escribe primero en IndexedDB (`src/lib/data/store.ts`) y las pantallas leen de ahí, así que funcionan sin conexión.
- Con cuenta, los cambios se envían en lote con la RPC `sync_push` y se leen con `sync_pull` (`src/lib/data/sync.ts`). Los identificadores los genera el cliente, así que repetir un envío no duplica nada.
- Si dos dispositivos cambian lo mismo, gana el último que sincroniza. Mientras un dispositivo tenga cambios sin enviar, no aplica los datos del servidor.
- El entreno en curso solo está en el dispositivo; se sincroniza al terminarlo.
- El service worker (`src/app/sw.ts`) guarda las pantallas y el catálogo. Solo existe en el build de producción.

## Conectar Supabase

El proyecto de Stak en Supabase es `gjfuogexzeecnyaakzcg` (us-east-1) y tiene aplicadas las seis primeras migraciones. Las dos siguientes (`20261206000002_measurement_types.sql` y `20261206000003_length_unit.sql`: medidas por lado y unidad de medidas) deben aplicarse antes de publicar la versión que las usa. Sus versiones remotas no coinciden con los nombres de archivo (se aplicaron por API), así que antes de usar `supabase db push` hay que reconciliarlas con `supabase migration repair`.

Para montar otro desde cero:

1. Crea un proyecto y aplica en orden los archivos de `supabase/migrations/`.
2. Copia `.env.example` a `.env.local` y completa la URL y la clave publicable.
3. En Authentication → URL Configuration, añade `<tu-dominio>/**` a las URL de redirección.
4. Para Apple y Google, activa cada proveedor con sus credenciales. Configura también un SMTP propio y las plantillas de correo en español.
5. Catálogo: pega la clave secreta en `SUPABASE_SERVICE_ROLE_KEY` dentro de `.env.local` y ejecuta `npm run catalog -- ../exercises-dataset --upload`.

## Estado

Todos los módulos tienen sus pantallas y lógica. «Probado» significa: pruebas automáticas, recorrido en navegador (tamaño móvil) en modo local, y el modo con cuenta **contra un Supabase simulado** que ejecuta las migraciones reales. No se ha probado con una persona registrada en el proyecto real de Supabase, ni en un iPhone o Android físico.

| Módulo | Hecho | Falta o difiere |
| --- | --- | --- |
| M1 Acceso y onboarding | Registro, inicio de sesión, recuperación de contraseña, onboarding, legales | Apple y Google sin activar; correos de confirmación y recuperación sin probar |
| M2 Perfil y ajustes | Perfil, edición, unidades, descanso, exportar CSV, cerrar sesión, eliminar cuenta | No se envían recordatorios; el CSV se descarga en vez de llegar por correo |
| M3 Biblioteca | 1324 ejercicios con nombre en español e inglés (selector de idioma), búsqueda, filtros por equipo (18 tipos) y por músculo (19), ejercicios propios, notas, alternativas, técnica | Miniaturas y GIF (se activan con `NEXT_PUBLIC_EXERCISE_MEDIA=1`); los nombres en español son una traducción mía, sin revisar por una persona (P-24) |
| M4 Rutinas y programas | Programas del catálogo y propios, desactivar programa, rutinas propias con miniaturas, editor con reordenado | Las plantillas de programas necesitan que las valide un entrenador (P-02) |
| M5 Entreno en vivo | Series, descanso con sonido y vibración, cambiar ejercicio, resumen y récords, sin conexión | El aviso de descanso con la app en segundo plano (P-10); en iPhone no hay vibración |
| M6 Historial | Calendario, racha, editar y registrar entrenos pasados | — |
| M7 Estadísticas e Inicio | Gráficas, totales, series por músculo, récords, últimos 30 días | Rendimiento con 2 años de historial sin medir (RNF-09) |
| M8 Peso y medidas | Registro con teclado propio, meta, gráficas, medidas por zona (cuello y extremidades izquierda/derecha) en cm o in, independientes de la unidad del peso | La meta de peso no está en el onboarding (P-14); se edita tocando el registro, no deslizando (P-16) |

## Diferencias con el stack propuesto

- Sin TanStack Query: el estado es Zustand persistido en IndexedDB más la sincronización por RPC.
- Sin Recharts: las gráficas son SVG propios (`src/components/ui/charts.tsx`).
- Sin Edge Functions, `pg_cron`, Web Push ni Storage. Eliminar la cuenta es una RPC y el CSV se genera en el navegador.
- Estadísticas, récords y rachas se calculan en el dispositivo (`src/lib/domain`), no en SQL.
- Sin `supabase gen types`, Testing Library, Playwright, CI, Sentry ni analíticas.

## Decisiones tomadas

- **P-01:** pantalla «Crea tu cuenta» antes de «Plan listo» (el diseño no la tiene).
- **P-19:** la persona elige en Ajustes si la semana empieza en lunes o domingo.
- **P-24:** el dataset solo trae los nombres en inglés (las instrucciones sí vienen en español). `scripts/data-names-es.json` tiene los 1324 nombres en español; el selector de Ajustes elige cuál se muestra (preferencia del dispositivo, no viaja con la cuenta). Los pasos de técnica solo existen en español. La búsqueda entiende ambos idiomas.
- **P-23:** las miniaturas y GIF son de Gym visual (180×180, siempre con «© Gym visual»); están en `public/media` y se muestran con `NEXT_PUBLIC_EXERCISE_MEDIA=1`, también en Vercel. Crédito en el detalle del ejercicio y en Términos. Los filtros usan los muñecos de músculo que aportó el equipo (`public/muscles`) e iconos SVG propios para el equipo (`src/components/ui/previews.tsx`).
- **Programas propios:** son filas de `programs` con dueño (RLS), así `user_programs` y `routines` siguen apuntando a una fila real. Las rutinas de un programa propio solo cuentan en la agenda mientras está activo; las copiadas de un programa del catálogo pasan a ser de la persona al desactivarlo. `npm run dev:local` levanta la app sin Supabase para probar pantallas.
- Con 5 días en Push · Pull · Legs, el sexto entreno pasa a descanso; con 7, se mantienen los 6 del programa.
- `birth_date` es aproximada: el onboarding pide la edad.
- Historial → «Tiempo» es el total acumulado (RF-M6-03); si debe ser solo del mes, hay que cambiarlo.

## Pendiente antes de publicar

- Probar en el proyecto real de Supabase y en teléfonos (ver [PRUEBAS.md](PRUEBAS.md)).
- Apple y Google no están activados en Supabase: los botones muestran un aviso.
- SMTP propio (el integrado es muy limitado) y plantillas de correo en español.
- Datos legales entre corchetes en `src/app/legal/page.tsx` y revisión legal (P-20).
- Recordatorios: el interruptor guarda la preferencia, pero no se envía ninguna notificación.
- Las sesiones usan cookies que el navegador puede leer; RNF-04 pide `httpOnly`. Hay que decidir si se acepta o se cambia la arquitectura de acceso.
- Si el servidor rechaza un cambio, queda pendiente y ese dispositivo deja de recibir datos de otros. Falta una forma de resolverlo desde la app.
- Auditoría de accesibilidad (RNF-06), textos preparados para traducir (RNF-10) y monitoreo de errores (RNF-12).
- Las pantallas de acceso cargan unos 220 KB de JavaScript inicial; el objetivo (RNF-02) es menos de 200 KB.
