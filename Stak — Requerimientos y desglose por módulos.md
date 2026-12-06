# Stak — Requerimientos y desglose por módulos

Dec 4, 2026 · @Derek

## Resumen y alcance

Stak es una app web orientada a móviles (PWA) para planificar y registrar entrenamientos de gimnasio. Se divide en 8 módulos y se construye con Next.js en Vercel y Supabase como backend. Este documento parte de las 25 pantallas del diseño y define qué construir, en qué orden y con qué tecnología.

**Alcance de la versión 1:** registro e inicio de sesión, onboarding con plan sugerido, biblioteca de ejercicios, rutinas y programas, registro del entreno en vivo, historial, estadísticas y récords, peso corporal, medidas y ajustes.

**Fuera de alcance (no aparece en las pantallas):** pagos o suscripción, funciones sociales, entrenador o roles de equipo, integración con Apple Health o Google Fit, app nativa en tiendas, nutrición y calorías.

**Convenciones del documento**

- Módulos: M1 a M8.
- Requerimientos funcionales: RF-Mx-nn (ej. RF-M5-03).
- Requerimientos no funcionales: RNF-nn. Reglas de negocio: RN-nn. Criterios de aceptación: CA-Mx-nn.
- **\[Supuesto\]** = decisión tomada sin que las pantallas la confirmen. **\[Pregunta\]** = hay que decidirla con el equipo o el cliente. Todas se repiten en la última sección.
- Los datos que muestran las pantallas (pesos, fechas, récords) son de ejemplo; no son reglas.

## Inventario de pantallas por módulo

Las 25 pantallas del canvas de diseño se reparten en 8 módulos. La tabla indica qué hace cada pantalla y qué datos lee o escribe.

| # | Pantalla (artboard) | Módulo | Qué hace | Datos que usa |
| --- | --- | --- | --- | --- |
| 1 | Bienvenida (OnboardingWelcome) | M1 | Entrada a la app: Empezar, Iniciar sesión, enlaces legales | — |
| 2 | Iniciar sesión (Login) | M1 | Correo y contraseña, Apple, Google, recuperar contraseña | Cuenta |
| 3 | Términos y privacidad (Terms) | M1 | Texto legal en dos pestañas | Contenido estático |
| 4 | Onboarding 1 — tus datos (OnboardingProfile) | M1 | Unidades, edad, altura, peso, sexo | Perfil, primer registro de peso |
| 5 | Onboarding 2 — objetivo (Onboarding) | M1 | Objetivo y días por semana | Perfil |
| 6 | Onboarding 3 — experiencia (OnboardingExperience) | M1 | Nivel, lugar de entreno, minutos por sesión | Perfil |
| 7 | Onboarding 4 — plan listo (OnboardingPlan) | M1 | Programa sugerido, semana tipo, recordatorio | Programa activo, ajustes |
| 8 | Perfil y progreso (Progress) | M2 | Resumen de cuenta, peso, meta semanal, medidas, accesos a ajustes | Perfil, peso, medidas, entrenos |
| 9 | Ajustes (Settings) | M2 | Unidades, descanso por defecto, recordatorios, exportar, cerrar sesión, eliminar cuenta | Ajustes, cuenta |
| 10 | Biblioteca de ejercicios (ExerciseLibrary) | M3 | Buscar y filtrar por grupo muscular | Catálogo de ejercicios |
| 11 | Crear ejercicio (CreateExercise) | M3 | Ejercicio personalizado: músculo, equipo, tipo de registro, notas | Ejercicios del usuario |
| 12 | Detalle de ejercicio (Exercise) | M3 / M7 | 1RM estimado, récords, historial del ejercicio | Series registradas |
| 13 | Opciones de ejercicio (ExerciseOptions) | M3 / M5 | Técnica, cambiar por alternativa, notas, quitar del entreno | Ejercicio, sesión activa |
| 14 | Rutinas (Routines) | M4 | Programa activo y lista de rutinas | Rutinas, programa |
| 15 | Programas (Programs) | M4 | Catálogo de programas, detalle semanal, activar | Programas |
| 16 | Crear / editar rutina (RoutineEditor) | M4 | Nombre, días, ejercicios con series, reps y descanso; eliminar | Rutina y sus ejercicios |
| 17 | Agregar ejercicios (AddExercise) | M4 | Selección múltiple de ejercicios para la rutina | Catálogo |
| 18 | Entreno en curso (Workout) | M5 | Registrar series, temporizador de descanso, terminar o descartar | Sesión, series |
| 19 | Resumen del entreno (Summary) | M5 | Totales, récords nuevos, músculos, esfuerzo percibido, guardar | Sesión, récords |
| 20 | Historial (History) | M6 | Calendario mensual, racha, sesiones recientes | Sesiones |
| 21 | Inicio (Main) | M7 | Rutina de hoy, métricas, últimos 30 días, volumen, reps, peso | Agregados de todos los módulos |
| 22 | Estadísticas (Stats) | M7 | Totales por rango, volumen/reps/series por semana, series por músculo | Agregados |
| 23 | Peso corporal — historial (WeightHistory) | M8 | Gráfica, progreso a la meta, registros | Registros de peso |
| 24 | Registrar peso (LogWeight) | M8 | Teclado numérico, unidad, fecha y hora, en ayunas | Registros de peso |
| 25 | Medidas corporales (Measurements) | M8 | Seis medidas, gráfica y nueva medición | Medidas |

## Stack tecnológico

La recomendación es Next.js con TypeScript como PWA en Vercel y Supabase para base de datos, autenticación, archivos y funciones. Todas las piezas tienen integración oficial entre sí y el equipo ya trabaja con React, Supabase y Vercel.

| Capa | Tecnología | Por qué |
| --- | --- | --- |
| Framework | Next.js 15 (App Router) + React + TypeScript | Despliegue nativo en Vercel, rutas por pantalla, renderizado en servidor para sesiones con cookies y Route Handlers para lógica ligera. |
| Estilos y UI | Tailwind CSS + componentes accesibles sobre Radix (shadcn/ui) | El diseño es oscuro, de tarjetas y píldoras; Tailwind lo replica rápido. Radix da diálogos, hojas inferiores, switches y pestañas accesibles, que el diseño usa en muchas pantallas. |
| Tipografía | Inter con next/font | Es la fuente del diseño; next/font la sirve sin bloquear la carga. |
| PWA | Web App Manifest + service worker (Serwist) | Permite instalar la app en el iPhone, abrir a pantalla completa y seguir registrando un entreno sin conexión. |
| Datos del servidor | TanStack Query + supabase-js | Caché, reintentos y actualización optimista (marcar una serie se ve al instante). |
| Estado del entreno en vivo | Zustand persistido en IndexedDB | El entreno en curso no debe perderse si se cierra la pestaña o falla la red; se sincroniza al terminar. |
| Formularios y validación | React Hook Form + Zod | Validación tipada y compartida entre cliente y servidor (perfil, rutina, ejercicio, peso). |
| Gráficas | Recharts | Cubre las gráficas del diseño: línea (1RM, peso), área (volumen), barras (reps, medidas, series por músculo). |
| Base de datos | Supabase Postgres + Row Level Security | Datos relacionales (rutinas → ejercicios → series). RLS garantiza que cada usuario solo vea lo suyo. |
| Autenticación | Supabase Auth: correo y contraseña, Apple, Google | Son los tres métodos de la pantalla de inicio de sesión. Incluye recuperación de contraseña por correo. |
| Lógica del servidor | Vistas y funciones SQL (RPC) + Supabase Edge Functions | SQL para agregados (volumen, rachas, récords). Edge Functions para exportar CSV, eliminar cuenta y enviar recordatorios. |
| Tareas programadas | pg\_cron (Supabase) | Dispara los recordatorios a la hora configurada por cada usuario. |
| Notificaciones | Web Push (VAPID) desde Edge Function | Recordatorios de entreno. En iPhone solo funciona con la PWA instalada (iOS 16.4 o superior). **\[Pregunta\]** ¿hace falta un respaldo por correo? |
| Archivos | Supabase Storage | Exportaciones CSV y, si se aprueban, imágenes de ejercicios. |
| Tipos | `supabase gen types` | Tipos TypeScript generados del esquema para no desalinear frontend y base de datos. |
| Pruebas | Vitest + Testing Library; Playwright con viewport de iPhone | Unitarias para cálculos (1RM, volumen, rachas) y de extremo a extremo para los flujos principales. |
| CI/CD | GitHub + despliegues de vista previa de Vercel + migraciones con Supabase CLI | Cada PR tiene su URL de prueba; el esquema se versiona como migraciones. |
| Monitoreo | Sentry + Vercel Analytics | Errores en producción y rendimiento real en móviles. |

**\[Supuesto\]** No se necesita app nativa en v1. Si más adelante se exige publicar en tiendas, la PWA puede envolverse con Capacitor sin reescribir la interfaz.

**Catálogo de ejercicios:** [exercises-dataset](https://github.com/hasaneyldrm/exercises-dataset) (datos e instrucciones bajo MIT), importado a Supabase con un script de Node y su media alojada en Supabase Storage. El detalle está en M3, "Fuente del catálogo".

## Arquitectura y modelo de datos

La app es una PWA que lee y escribe directamente en Supabase, protegida por RLS. Vercel sirve la app, gestiona la sesión con cookies y aloja la poca lógica que no conviene poner en SQL. El entreno en curso vive primero en el teléfono (IndexedDB) y se sincroniza al terminar.

&#91;embedded content: arquitectura · PWA, Vercel, Supabase y servicios externos\]

La ruta inferior (supabase-js) es la que lleva casi todo el tráfico; Next.js solo interviene en el arranque de sesión y en el renderizado inicial.

### Tablas principales

Todas las tablas del usuario llevan `user_id` con RLS y `ON DELETE CASCADE`. Las de catálogo tienen `owner_id` nulo y son de solo lectura.

| Tabla | Módulo | Contenido |
| --- | --- | --- |
| `profiles` | M1, M2 | Nombre, sexo, fecha de nacimiento, altura (cm), objetivo, nivel, lugar, días por semana, minutos por sesión, meta de peso (kg) |
| `user_settings` | M2 | Unidades, descanso por defecto, recordatorio y hora, zona horaria |
| `legal_acceptances` | M1 | Documento, versión, fecha |
| `push_subscriptions` | M2 | Endpoint y claves de Web Push por dispositivo |
| `exercises` | M3 | source\_id del dataset, name\_es, name\_en, grupo muscular, target, equipo, tipo de registro, rutas de miniatura y GIF, `owner_id` (nulo = catálogo), `archived_at` |
| `exercise_steps`, `exercise_alternatives`, `exercise_notes` | M3 | Técnica por pasos, alternativas y notas personales |
| `programs`, `program_days` | M4 | Catálogo de programas y su semana tipo |
| `user_programs` | M4 | Programa del usuario, fecha de inicio, activo |
| `routines`, `routine_exercises` | M4 | Rutinas, días, ejercicios con orden, series, reps mín/máx y descanso |
| `workout_sessions` | M5 | Rutina, inicio, fin, estado (`in_progress`, `completed`, `discarded`), esfuerzo |
| `session_exercises`, `session_sets` | M5 | Ejercicios de la sesión y series con peso (kg), reps y completada |
| `personal_records` | M5, M7 | Ejercicio, tipo de récord, valor, sesión y fecha |
| `weekly_stats`, `exercise_stats` | M7 | Tablas resumen que se actualizan al cerrar cada sesión |
| `body_weights` | M8 | Peso (kg), fecha y hora, en ayunas |
| `body_measurements` | M8 | Tipo de medida, valor (cm), fecha |

## Roles de usuario y permisos

Las pantallas solo muestran un tipo de usuario: el que entrena y gestiona sus propios datos. Se proponen tres roles; el de administrador es un **\[Supuesto\]** porque alguien debe mantener el catálogo de ejercicios y programas, aunque no tenga pantalla.

| Acción | Visitante (sin sesión) | Usuario | Administrador de contenido **\[Supuesto\]** |
| --- | --- | --- | --- |
| Ver Bienvenida, Términos y privacidad | Sí | Sí | Sí |
| Crear cuenta, iniciar sesión, recuperar contraseña | Sí | — | — |
| Leer catálogo global de ejercicios y programas | No | Sí | Sí |
| Crear, editar y borrar ejercicios, rutinas, entrenos, pesos y medidas propios | No | Sí | Sí |
| Ver datos de otro usuario | No | No | No (solo soporte con acceso a base de datos) |
| Crear o editar ejercicios y programas globales | No | No | Sí |
| Exportar o eliminar su cuenta | No | Sí | Sí |

**Cómo se aplica:** políticas RLS en todas las tablas con `user_id = auth.uid()`. Las tablas de catálogo son de solo lectura para usuarios y escribibles solo con el rol `admin` (claim en el JWT o tabla `admins`).

**\[Pregunta\]** ¿El administrador necesita un panel web en v1, o basta con editar el catálogo desde Supabase Studio y scripts de carga?

## M1 — Autenticación y onboarding

**Objetivo:** que una persona cree su cuenta o entre a la suya y, en menos de un minuto, termine con un perfil y un programa sugerido. **Pantallas:** Bienvenida, Iniciar sesión, Términos y privacidad, Onboarding 1 a 4.

### Flujos de usuario

1. **Registro:** Bienvenida → Empezar → Tus datos → Objetivo → Experiencia y equipo → Plan listo → Inicio.
2. **Inicio de sesión:** Bienvenida → Ya tengo cuenta → correo y contraseña, Apple o Google → Inicio.
3. **Recuperar contraseña:** Iniciar sesión → ¿Olvidaste tu contraseña? → correo con enlace → nueva contraseña.
4. **Legal:** Bienvenida o Ajustes → Términos y privacidad.

**\[Pregunta\]** El diseño pide los datos antes de crear la cuenta, pero no tiene pantalla para elegir correo y contraseña al registrarse. Opciones: (a) añadir una pantalla "Crea tu cuenta" antes de Plan listo, o (b) registrar con Apple, Google o enlace mágico. Mientras se decide, los datos del onboarding se guardan en el dispositivo y se suben al crear la cuenta **\[Supuesto\]**.

### Requerimientos funcionales

- **RF-M1-01** Registrar cuenta con correo y contraseña de al menos 8 caracteres.
- **RF-M1-02** Iniciar sesión con correo y contraseña, Apple o Google.
- **RF-M1-03** Mostrar u ocultar la contraseña al escribirla.
- **RF-M1-04** Enviar un enlace de recuperación de contraseña al correo.
- **RF-M1-05** Guardar unidades (lbs/ft o kg/cm), edad, altura, peso actual y sexo (Hombre, Mujer, Otro).
- **RF-M1-06** Guardar objetivo (ganar músculo, ganar fuerza, perder grasa, mantenerse) y días por semana (3 a 7).
- **RF-M1-07** Guardar experiencia (principiante, intermedio, avanzado), lugar (gimnasio, gym básico, casa) y minutos por sesión (45, 60, 75, 90+).
- **RF-M1-08** Sugerir un programa según las respuestas y mostrar su semana tipo (ver RN-01).
- **RF-M1-09** Activar o no el recordatorio desde Plan listo.
- **RF-M1-10** Mostrar Términos y Privacidad; registrar fecha y versión aceptadas.
- **RF-M1-11** Permitir volver al paso anterior sin perder lo ya respondido.
- **RF-M1-12** Redirigir a Inicio si ya hay sesión, y a Bienvenida si no la hay.

### Criterios de aceptación

- **CA-M1-01** Con correo y contraseña válidos, el usuario llega a Inicio en menos de 3 s con buena conexión.
- **CA-M1-02** Con credenciales incorrectas aparece un mensaje que no revela si el correo existe.
- **CA-M1-03** Al cambiar de lbs/ft a kg/cm en Tus datos, la altura y el peso se convierten sin perder precisión al volver.
- **CA-M1-04** Al terminar el onboarding existen perfil, primer registro de peso, programa activo y ajustes de recordatorio.
- **CA-M1-05** Un usuario que cierra la app a mitad del onboarding retoma en el mismo paso.

### Tareas

**Frontend**

- [ ] Pantallas Bienvenida, Iniciar sesión y Términos (pestañas)
- [ ] Asistente de 4 pasos con barra de progreso y estado persistido en el dispositivo
- [ ] Conversión de unidades en vivo (lbs↔kg, ft/in↔cm)
- [ ] Guardas de ruta: con sesión → Inicio; sin sesión → Bienvenida; onboarding incompleto → paso pendiente

**Backend**

- [ ] Configurar Supabase Auth: correo, Apple, Google, plantilla de recuperación en español
- [ ] Función `complete_onboarding` (RPC) que guarda perfil, peso inicial, ajustes y programa en una sola transacción
- [ ] Lógica de sugerencia de programa (RN-01)

**Base de datos**

- [ ] Tablas `profiles`, `user_settings`, `legal_acceptances`; trigger que crea `profiles` al registrarse
- [ ] Políticas RLS de lectura y escritura propias

**Integraciones**

- [ ] Apple Developer: Service ID, clave y dominio verificado
- [ ] Google Cloud: cliente OAuth y pantalla de consentimiento
- [ ] Proveedor SMTP propio para correos de Auth (el de Supabase tiene límite bajo)

### Dependencias

Depende de M4 (catálogo de programas para sugerir uno) y de M8 (primer registro de peso). Todos los demás módulos dependen de M1 por la sesión.

## M2 — Perfil, ajustes y recordatorios

**Objetivo:** que el usuario vea su progreso general y controle sus preferencias, recordatorios y cuenta. **Pantallas:** Perfil y progreso, Ajustes. También reutiliza Onboarding 1 y 2 para editar perfil y objetivo.

### Flujos de usuario

1. **Ver perfil:** barra inferior → Perfil → peso, meta semanal, medidas, objetivo, unidades, recordatorios.
2. **Cambiar preferencias:** Perfil → engrane → Ajustes → unidades, descanso por defecto, recordatorio y hora.
3. **Editar perfil u objetivo:** Ajustes → Editar perfil u Objetivo → pantalla de onboarding correspondiente en modo edición → guardar y volver.
4. **Exportar datos:** Ajustes → Exportar mis datos → se genera un CSV y se envía al correo.
5. **Cerrar sesión:** Ajustes → Cerrar sesión → Bienvenida.
6. **Eliminar cuenta:** Ajustes → Eliminar cuenta → confirmación → se borran todos los datos → Bienvenida.

### Requerimientos funcionales

- **RF-M2-01** Mostrar nombre, iniciales, total de entrenos y fecha de alta.
- **RF-M2-02** Mostrar la meta semanal (entrenos hechos / días objetivo de la semana en curso).
- **RF-M2-03** Cambiar unidades (lbs o kg) y convertir en pantalla todos los pesos ya guardados.
- **RF-M2-04** Elegir el descanso por defecto entre 1:00, 1:30, 2:00, 2:30 y 3:00 min.
- **RF-M2-05** Activar o desactivar el recordatorio y elegir su hora.
- **RF-M2-06** Enviar el recordatorio solo los días de entreno del programa activo (texto de Plan listo: "Días de entreno · 6:00 a. m.").
- **RF-M2-07** Editar perfil y objetivo reutilizando las pantallas del onboarding.
- **RF-M2-08** Exportar todos los datos del usuario en CSV y enviarlos por correo.
- **RF-M2-09** Cerrar sesión en el dispositivo actual.
- **RF-M2-10** Eliminar la cuenta y todos sus datos tras una confirmación explícita.
- **RF-M2-11** Mostrar la versión de la app.

### Criterios de aceptación

- **CA-M2-01** Tras cambiar a kg, Inicio, Historial de peso y Entreno en curso muestran kg sin recargar la app.
- **CA-M2-02** Con el recordatorio apagado, el control de hora queda deshabilitado y no llega ninguna notificación.
- **CA-M2-03** Al eliminar la cuenta, un nuevo inicio de sesión con el mismo correo falla y no queda ninguna fila del usuario en la base de datos.
- **CA-M2-04** El CSV exportado contiene entrenos, series, pesos y medidas con encabezados en español.

### Tareas

**Frontend**

- [ ] Pantalla Perfil con tarjetas de peso, meta semanal, medidas y accesos
- [ ] Pantalla Ajustes con selector de unidades, ciclos de opciones, switch y hoja de confirmación
- [ ] Modo edición de Onboarding 1 y 2 (mismo componente, otro destino al guardar)
- [ ] Helper global de formato de unidades usado por todos los módulos
- [ ] Registro de suscripción Web Push y aviso para instalar la PWA en iPhone

**Backend**

- [ ] Edge Function `export-data`: genera CSV, lo sube a Storage y envía un enlace temporal por correo
- [ ] Edge Function `delete-account`: borra datos y el usuario de Auth
- [ ] Edge Function `send-reminders` + tarea pg\_cron cada 15 min

**Base de datos**

- [ ] Columnas en `user_settings`: `units`, `default_rest_sec`, `reminder_enabled`, `reminder_time`, `timezone`
- [ ] Tabla `push_subscriptions`
- [ ] `ON DELETE CASCADE` desde `auth.users` en todas las tablas del usuario

**Integraciones**

- [ ] Claves VAPID para Web Push
- [ ] Proveedor de correo para la exportación

### Dependencias

Depende de M1 (sesión y perfil), M4 (días de entreno del programa activo), M6 (total de entrenos) y M8 (peso y medidas en la tarjeta de Perfil).

## M3 — Biblioteca de ejercicios

**Objetivo:** ofrecer un catálogo buscable de ejercicios, con su técnica y alternativas, y permitir que el usuario cree los suyos. **Pantallas:** Biblioteca de ejercicios, Crear ejercicio, Detalle de ejercicio (la parte de datos del ejercicio; las métricas son de M7), Opciones de ejercicio.

### Flujos de usuario

1. **Explorar:** Rutinas → Ejercicios (o lupa) → buscar por nombre y filtrar por grupo muscular → Detalle.
2. **Crear ejercicio:** Biblioteca → + (o "crea el ejercicio" cuando no hay resultados) → nombre, músculo, equipo, tipo de registro, notas → Guardar → vuelve a la Biblioteca con el ejercicio en la lista.
3. **Opciones:** Detalle → "…" o Entreno en curso → ejercicio de "Siguiente" → técnica, cambiar por alternativa, notas, historial.

### Requerimientos funcionales

- **RF-M3-01** Listar ejercicios en orden alfabético con miniatura, nombre, músculo principal y equipo.
- **RF-M3-02** Buscar por nombre en español y en inglés sin distinguir mayúsculas ni tildes ("sentadilla" y "squat" encuentran el mismo ejercicio).
- **RF-M3-03** Filtrar por grupo muscular: Pecho, Espalda, Piernas, Hombros, Brazos, Core y Cardio (mapeo del dataset).
- **RF-M3-04** Mostrar un estado vacío con enlace a crear ejercicio cuando no hay resultados.
- **RF-M3-05** Crear un ejercicio propio con nombre, músculo principal, equipo (barra, mancuernas, polea, máquina, peso corporal, banda, kettlebell, con lastre, fitball, otro), tipo de registro (peso y reps, solo reps, tiempo, distancia) y notas de técnica opcionales.
- **RF-M3-06** Mostrar la técnica de cada ejercicio del catálogo con los pasos en español del dataset y su GIF, si hay licencia (P-23).
- **RF-M3-07** Proponer hasta 5 alternativas con el mismo músculo objetivo.
- **RF-M3-08** Guardar notas personales por ejercicio.
- **RF-M3-09** Editar y borrar solo los ejercicios propios; los del catálogo son de solo lectura.
- **RF-M3-10** Mostrar músculo objetivo y músculos secundarios en el detalle del ejercicio.
- **RF-M3-11** Mostrar el crédito "© Gym visual" junto a toda imagen o GIF del catálogo.

### Criterios de aceptación

- **CA-M3-01** La búsqueda responde en menos de 200 ms con los 1.324 ejercicios del catálogo más los propios.
- **CA-M3-02** No se puede guardar un ejercicio sin nombre ni con un nombre que ya existe en la biblioteca del usuario.
- **CA-M3-03** Un ejercicio propio aparece al instante en la Biblioteca y en Agregar ejercicios (M4).
- **CA-M3-04** Borrar un ejercicio usado en entrenos pasados no borra ese historial (se archiva).

### Tareas

**Frontend**

- [ ] Biblioteca con búsqueda, chips de filtro y lista virtualizada
- [ ] Formulario Crear ejercicio con validación Zod
- [ ] Pantalla Opciones: técnica, alternativas desplegables, notas, quitar del entreno

**Backend**

- [ ] Consulta del catálogo global + propios en una sola llamada, cacheada en el cliente
- [ ] Búsqueda sin tildes con la extensión `unaccent`

**Base de datos**

- [ ] Tablas `exercises` (`owner_id` nulo = catálogo), `exercise_steps`, `exercise_alternatives`, `exercise_notes`
- [ ] Enums `muscle_group`, `equipment`, `tracking_type`
- [ ] Borrado lógico (`archived_at`) para ejercicios con historial
- [ ] Script de carga del catálogo inicial

**Integraciones**

- [ ] Importar exercises-dataset (ver "Fuente del catálogo" más abajo)

### Dependencias

Depende de M1. M4 y M5 dependen de M3: las rutinas y los entrenos se arman con estos ejercicios.

**Resuelto con el dataset:** cada ejercicio trae músculo objetivo y secundarios. Las "series por músculo" de M7 siguen contando solo el grupo principal (RN-08).

### Fuente del catálogo: exercises-dataset

El catálogo global de Stak se carga desde [exercises-dataset](https://github.com/hasaneyldrm/exercises-dataset): 1.324 ejercicios con instrucciones paso a paso en 10 idiomas (incluido español), una miniatura y un GIF de 180×180 por ejercicio. Cubre todos los grupos musculares y equipos que usan las pantallas, así que no hace falta escribir un catálogo propio.

**Qué trae cada ejercicio y cómo lo usa la app** (según [exercises.schema.json](https://github.com/hasaneyldrm/exercises-dataset/blob/main/data/exercises.schema.json))

| Campo del dataset | Ejemplo | Uso en Stak |
| --- | --- | --- |
| `id` | "0001" | `exercises.source_id`, clave para recargas idempotentes |
| `name` | "3/4 sit-up" | Solo viene en inglés: se guarda como `name_en` y se traduce a `name_es` (P-24) |
| `body_part` | "waist" (10 valores) | Chip de grupo muscular de la Biblioteca, con el mapeo de abajo |
| `target` | "abs" | Músculo objetivo en el detalle y base de las alternativas |
| `muscle_group`, `secondary_muscles` | — | Músculos secundarios en el detalle (resuelve P-05) |
| `equipment` | "body weight" | Filtro y etiqueta de equipo, con el mapeo de abajo |
| `instruction_steps.es` | lista de pasos | Tarjeta Técnica de Opciones de ejercicio |
| `image`, `gif_url` | `images/0001-….jpg` | Miniatura en Biblioteca; GIF en Técnica (P-26) |
| `attribution` | "© Gym visual — https://gymvisual.com/" | Crédito visible junto a cada imagen |
| `media_id`, `created_at` | — | Control de cambios entre cargas |

**Mapeo de grupo muscular** (body\_part → chip de la app)

| body\_part | Ejercicios | Chip en Stak |
| --- | --- | --- |
| upper arms, lower arms | 292 + 37 | Brazos |
| upper legs, lower legs | 227 + 59 | Piernas |
| back | 203 | Espalda |
| waist | 169 | Core |
| chest | 163 | Pecho |
| shoulders, neck | 143 + 2 | Hombros **\[Supuesto\]** para cuello |
| cardio | 29 | Cardio: chip nuevo que el diseño no tiene (P-25) |

**Mapeo de equipo** (equipment → opción de la app)

| equipment | Ejercicios | Opción en Stak |
| --- | --- | --- |
| body weight | 325 | Peso corporal |
| dumbbell | 294 | Mancuernas |
| cable | 157 | Polea |
| barbell, ez barbell | 154 + 23 | Barra (barra Z como variante) |
| leverage machine, smith machine | 81 + 48 | Máquina |
| band | 54 | Banda |
| kettlebell, weighted, stability ball, other | 41 + 36 + 28 + 83 | Opciones nuevas: Kettlebell, Con lastre, Fitball, Otro (P-25) |

**Tipo de registro:** el dataset no lo trae. Se deduce al cargar **\[Supuesto\]**: cardio → tiempo; peso corporal → solo reps; el resto → peso y reps. Isométricos como la plancha se corrigen a mano a tiempo.

#### Cómo se implementa

1. **Fijar la versión.** El script descarga el repositorio en un commit concreto (nunca `main` a ciegas) y guarda ese hash en la tabla `catalog_imports`.
2. **Validar.** Cada registro se valida contra `exercises.schema.json` con Ajv; si un registro falla, la carga se detiene y no se escribe nada.
3. **Transformar.** Se aplican los mapeos de grupo, equipo y tipo de registro, y se genera un texto normalizado sin tildes para la búsqueda.
4. **Traducir nombres.** Las instrucciones ya vienen en español, los nombres no. Se propone traducción asistida y revisión manual de los ejercicios que usan los programas del catálogo; mientras tanto se muestra el nombre en inglés (P-24).
5. **Cargar en Supabase.** Upsert por `source_id` en `exercises` (`owner_id` nulo), `exercise_steps` (idioma y orden) y `exercise_muscles`. El script es idempotente y se puede volver a correr.
6. **Alojar la media.** Las 1.324 miniaturas y los 1.324 GIF se suben a un bucket público de Supabase Storage (`exercise-media`). No se enlaza a GitHub directamente: no hay garantía de disponibilidad y aplica límites de tráfico.
7. **Precalcular alternativas.** Para cada ejercicio, hasta 5 con el mismo `target`, ordenadas por equipo parecido, en `exercise_alternatives` (RF-M3-07).
8. **Rehacer los programas de M4** con ejercicios reales del dataset (por ejemplo, Press de banca = "barbell bench press").
9. **Actualizaciones futuras.** Volver a correr el script con un commit nuevo. Los ejercicios que el dataset retire se archivan, nunca se borran, para no romper el historial (RN-15).

#### Licencia y uso de la media

Según el [NOTICE](https://github.com/hasaneyldrm/exercises-dataset/blob/main/NOTICE.md), los datos y las instrucciones están bajo licencia MIT: se pueden usar en la app conservando el aviso de copyright. Las imágenes y los GIF son propiedad de Gym visual, se redistribuyen "con permiso" solo a 180×180 y su reutilización se rige por los términos de Gym visual; el propio aviso dice que clonar el repositorio no es una licencia. El README además presenta el dataset como de uso educativo y de investigación.

**\[Pregunta\] P-23, bloquea el lanzamiento:** hay que pedir a Gym visual una licencia para usar su media en Stak, sobre todo si la app se va a cobrar. Plan B: lanzar solo con texto (nombre, músculos y pasos) y añadir la media cuando haya licencia. No es asesoría legal; conviene que lo revise un abogado junto con P-20.

#### Tareas del catálogo

- [ ] Script de importación en Node (descarga por commit, validación con Ajv, mapeos, upsert)
- [ ] Tablas `catalog_imports`, `exercise_muscles` y columnas `source_id`, `name_en`, `name_es`, `target`, `image_path`, `gif_path` en `exercises`
- [ ] Bucket `exercise-media` en Storage y subida de 2.648 archivos
- [ ] Traducción y revisión de nombres al español
- [ ] Cálculo de alternativas por músculo objetivo
- [ ] Miniatura en Biblioteca y Agregar ejercicios; GIF y crédito en la tarjeta Técnica
- [ ] Caché del catálogo (sin media) en IndexedDB para usarlo sin conexión en el entreno

## M4 — Rutinas y programas

**Objetivo:** que el usuario tenga un plan semanal claro, ya sea un programa del catálogo o rutinas propias, y sepa qué le toca hoy. **Pantallas:** Rutinas, Programas, Crear / editar rutina, Agregar ejercicios.

### Flujos de usuario

1. **Ver plan:** barra inferior → Rutinas → programa activo con semana actual → rutinas con la de HOY marcada → Empezar.
2. **Cambiar programa:** Rutinas → Programas → abrir uno → ver su semana → Empezar este programa.
3. **Crear rutina:** Rutinas → + → nombre, días → Agregar ejercicios (selección múltiple) → ajustar series, reps y descanso → Guardar.
4. **Editar rutina:** Rutinas → nombre de la rutina → cambiar, reordenar o quitar ejercicios → Guardar.
5. **Eliminar rutina:** Editar rutina → Eliminar rutina → confirmación.

### Requerimientos funcionales

- **RF-M4-01** Listar programas con nombre, nivel, días por semana, duración en semanas y descripción.
- **RF-M4-02** Mostrar la semana tipo de un programa (día → rutina o descanso).
- **RF-M4-03** Activar un programa; solo puede haber uno activo.
- **RF-M4-04** Mostrar el avance del programa activo (semana actual de N).
- **RF-M4-05** Listar las rutinas con número de ejercicios, duración estimada y vista previa de los ejercicios.
- **RF-M4-06** Marcar con "HOY" la rutina que corresponde al día según el programa activo.
- **RF-M4-07** Crear y editar rutinas: nombre, días de la semana, ejercicios.
- **RF-M4-08** Agregar varios ejercicios a la vez desde un buscador con sugerencias según la rutina.
- **RF-M4-09** Por ejercicio: series (1 a 10), rango de reps (3–5 a 15–20) y descanso (0:45 a 3:00).
- **RF-M4-10** Reordenar ejercicios arrastrando.
- **RF-M4-11** Calcular y mostrar totales de la rutina: ejercicios, series y minutos estimados (RN-05).
- **RF-M4-12** Eliminar una rutina con confirmación, conservando los entrenos ya hechos con ella.

### Criterios de aceptación

- **CA-M4-01** Al activar otro programa, el anterior queda inactivo y Rutinas e Inicio muestran el nuevo de inmediato.
- **CA-M4-02** No se puede guardar una rutina sin nombre o sin ejercicios.
- **CA-M4-03** El orden de los ejercicios tras arrastrar se mantiene al reabrir la rutina y en el entreno.
- **CA-M4-04** Eliminar una rutina no cambia ningún dato del Historial.
- **CA-M4-05** Si hoy es día de descanso, Rutinas no marca ninguna rutina con HOY.

### Tareas

**Frontend**

- [ ] Rutinas con navegación por pestañas (Mis rutinas, Programas, Ejercicios)
- [ ] Programas con tarjetas desplegables y semana tipo
- [ ] Editor de rutina: campos, días, lista con arrastrar y soltar, controles de series, reps y descanso
- [ ] Selector múltiple de ejercicios con barra inferior "Agregar N ejercicios"
- [ ] Hoja de confirmación de borrado

**Backend**

- [ ] Función `get_today_routine(user)` según programa activo y día de la semana en la zona horaria del usuario
- [ ] Función `activate_program` que desactiva el anterior y copia sus rutinas al usuario

**Base de datos**

- [ ] Tablas `programs`, `program_days` (catálogo); `user_programs` (activo, fecha de inicio)
- [ ] Tablas `routines`, `routine_exercises` (orden, series, reps mín/máx, descanso)
- [ ] Índice único parcial: un solo `user_programs` activo por usuario
- [ ] Contenido inicial: Push · Pull · Legs, Upper / Lower, Full Body, Fuerza 5×5

**Integraciones**

- [ ] Ninguna

### Dependencias

Depende de M1 y M3. M5 depende de M4 para empezar un entreno desde una rutina; M1 lo usa para sugerir programa; M2 para los días de recordatorio.

**\[Pregunta\]** ¿Las rutinas de un programa del catálogo se copian al usuario (puede editarlas) o quedan enlazadas y bloqueadas? Se propone copiarlas **\[Supuesto\]**.

**\[Pregunta\]** ¿Qué pasa al terminar las 8 semanas: se reinicia, se sugiere otro programa o solo se marca como completado?

**\[Pregunta\]** ¿Las cargas suben solas de una semana a otra (progresión automática), sobre todo en Fuerza 5×5? Las pantallas no lo muestran.

## M5 — Entreno en vivo y resumen

**Objetivo:** registrar cada serie con el menor número de toques, guiar el descanso y cerrar con un resumen que muestre los récords. Es el módulo de más uso y el que más debe cuidar la fiabilidad. **Pantallas:** Entreno en curso, Opciones de ejercicio (acciones durante el entreno), Resumen del entreno.

### Flujos de usuario

1. **Empezar:** Inicio → Empezar entreno (rutina de hoy) o Rutinas → ▶ de cualquier rutina → se crea la sesión con los ejercicios de la rutina.
2. **Registrar serie:** ver el valor anterior → ajustar peso y reps → ✓ → la fila se marca en verde y arranca el descanso.
3. **Descanso:** el temporizador cuenta hacia atrás desde el descanso del ejercicio; −15 / +15 lo ajustan.
4. **Durante el entreno:** agregar serie, abrir Opciones para cambiar el ejercicio por una alternativa, escribir notas o quitarlo.
5. **Terminar:** Terminar → diálogo con series hechas → Terminar y guardar → Resumen → esfuerzo percibido → Guardar entreno → Inicio. Alternativas: Seguir entrenando o Descartar entreno.

### Requerimientos funcionales

- **RF-M5-01** Crear una sesión a partir de una rutina, copiando ejercicios, series objetivo y descansos.
- **RF-M5-02** Mostrar cronómetro total de la sesión y posición (ejercicio N de M) con barra de progreso.
- **RF-M5-03** Mostrar por serie el resultado de la sesión anterior del mismo ejercicio ("Anterior").
- **RF-M5-04** Precargar peso y reps con los valores anteriores; permitir editarlos.
- **RF-M5-05** Marcar y desmarcar series como completadas.
- **RF-M5-06** Agregar series (máximo 10 por ejercicio **\[Supuesto\]**; el prototipo usa 6).
- **RF-M5-07** Iniciar el temporizador de descanso al completar una serie y ajustarlo en pasos de 15 s.
- **RF-M5-08** Avisar con vibración y sonido al terminar el descanso, si el navegador lo permite.
- **RF-M5-09** Cambiar un ejercicio por una alternativa, quitarlo o añadir notas sin salir del entreno.
- **RF-M5-10** Terminar con confirmación, mostrando series hechas sobre series planeadas.
- **RF-M5-11** Descartar el entreno sin guardar nada.
- **RF-M5-12** Resumen con duración, volumen, series, repeticiones, récords nuevos y reparto por músculo.
- **RF-M5-13** Registrar el esfuerzo percibido (Fácil, Bien, Duro, Muy duro, Máx).
- **RF-M5-14** Mostrar el 1RM estimado del ejercicio en curso ("RM 225").
- **RF-M5-15** Conservar el entreno en curso si se cierra la app o se pierde la conexión, y retomarlo al volver.

### Criterios de aceptación

- **CA-M5-01** Marcar una serie se refleja en pantalla en menos de 100 ms, con o sin conexión.
- **CA-M5-02** Con el modo avión activado se puede completar un entreno entero; al recuperar la red se sincroniza sin duplicados.
- **CA-M5-03** Si se cierra la pestaña a mitad, al abrir la app aparece el entreno en curso donde quedó.
- **CA-M5-04** El volumen del resumen es igual a la suma de peso × reps de las series completadas (RN-02).
- **CA-M5-05** Un récord aparece en el resumen solo si supera el mejor valor previo de ese ejercicio (RN-03).
- **CA-M5-06** Descartar no deja ninguna fila de la sesión en la base de datos.
- **CA-M5-07** Solo puede haber un entreno en curso por usuario.

### Tareas

**Frontend**

- [ ] Store del entreno (Zustand + IndexedDB) con cola de sincronización
- [ ] Pantalla Entreno: tabla de series con entradas numéricas grandes, ✓, agregar serie
- [ ] Temporizador de descanso con anillo de progreso; Wake Lock para que no se apague la pantalla
- [ ] Diálogo de terminar con tres salidas
- [ ] Pantalla Resumen con récords, barras por músculo y selector de esfuerzo
- [ ] Banner "Tienes un entreno en curso" en Inicio

**Backend**

- [ ] RPC `start_session(routine_id)` y `finish_session(session_id, payload)` idempotente (clave de cliente)
- [ ] Cálculo de récords y 1RM al cerrar la sesión (RN-03, RN-04)
- [ ] Función `get_previous_sets(exercise_id)`

**Base de datos**

- [ ] Tablas `workout_sessions` (inicio, fin, estado, esfuerzo, rutina), `session_exercises`, `session_sets` (peso, reps, completada, orden)
- [ ] Tabla `personal_records` (ejercicio, tipo, valor, sesión)
- [ ] Índice único parcial: una sesión `in_progress` por usuario

**Integraciones**

- [ ] APIs del navegador: Vibration, Screen Wake Lock, Notifications (para el fin del descanso con la app en segundo plano)

### Dependencias

Depende de M1, M3 y M4. M6 y M7 dependen de M5: todo el historial y las estadísticas salen de las sesiones guardadas.

**\[Pregunta\]** ¿Se puede empezar un entreno vacío, sin rutina? El diseño solo lo permite desde una rutina.

**\[Pregunta\]** En iPhone el temporizador se detiene si la PWA pasa a segundo plano. ¿Basta con calcularlo por hora de inicio al volver, o hace falta una notificación programada?

## M6 — Historial y calendario

**Objetivo:** que el usuario vea su constancia mes a mes y vuelva al detalle de cualquier entreno pasado. **Pantallas:** Historial y, para el detalle de una sesión pasada, Resumen del entreno en modo lectura.

### Flujos de usuario

1. **Ver constancia:** Inicio → tarjeta "Últimos 30 días" → Historial → calendario del mes con días entrenados, hoy y días futuros.
2. **Cambiar de mes:** flechas ‹ › en el calendario.
3. **Ver una sesión:** lista "Esta semana" → sesión → Resumen en modo lectura.

### Requerimientos funcionales

- **RF-M6-01** Mostrar un calendario mensual que distinga días entrenados, sin entreno, hoy y futuros.
- **RF-M6-02** Navegar entre meses; no avanzar más allá del mes actual.
- **RF-M6-03** Mostrar entrenos del mes, racha en semanas (RN-06) y tiempo total entrenado.
- **RF-M6-04** Listar las sesiones de la semana con día, rutina, duración, volumen y récords.
- **RF-M6-05** Abrir el resumen de cualquier sesión pasada.
- **RF-M6-06** Mostrar en Inicio los últimos 30 días como celdas: entrenado, perdido, descanso planificado y hoy (RN-07).

### Criterios de aceptación

- **CA-M6-01** Un entreno guardado aparece en el calendario y en la lista sin recargar.
- **CA-M6-02** Un entreno que cruza la medianoche cuenta en el día en que empezó, en la zona horaria del usuario.
- **CA-M6-03** El calendario de un mes con 31 días que empieza en sábado se muestra completo (6 filas).
- **CA-M6-04** La racha coincide con el cálculo de RN-06 en pruebas con datos fijos.

### Tareas

**Frontend**

- [ ] Componente calendario con estados de día y navegación por mes
- [ ] Lista de sesiones y vista de Resumen en modo lectura
- [ ] Rejilla de 30 días para Inicio

**Backend**

- [ ] Vista `daily_activity` (usuario, fecha local, sesiones, volumen)
- [ ] Funciones `get_month_calendar(year, month)` y `get_streak_weeks()`

**Base de datos**

- [ ] Índice `(user_id, started_at)` en `workout_sessions`
- [ ] Guardar `timezone` del usuario (M2) para agrupar por fecha local

**Integraciones**

- [ ] Ninguna

### Dependencias

Depende de M5 (sesiones) y M4 (días de descanso planificados para la rejilla de 30 días). M2 y M7 usan sus agregados.

**\[Pregunta\]** ¿Se puede editar o borrar un entreno pasado (por ejemplo, corregir un peso mal escrito)? Ninguna pantalla lo permite hoy.

**\[Pregunta\]** ¿Se puede registrar un entreno a posteriori ("ayer olvidé registrarlo")?

## M7 — Estadísticas, récords y dashboard de Inicio

**Objetivo:** convertir los entrenos guardados en progreso visible: qué toca hoy, cuánto se ha entrenado y qué ejercicios mejoran. **Pantallas:** Inicio, Estadísticas, Detalle de ejercicio (métricas y récords).

### Flujos de usuario

1. **Abrir la app:** Inicio → rutina de hoy con duración estimada y número de ejercicios → Empezar entreno.
2. **Revisar métricas:** Inicio → tarjetas de entrenos, series, volumen o gráficas → Estadísticas → cambiar rango (4S, 3M, 6M, 1A) y métrica (volumen, reps, series).
3. **Ver un ejercicio:** Estadísticas → ejercicios con más volumen, o Entreno → nombre del ejercicio → Detalle → 1RM estimado, rango, récords, historial reciente.

### Requerimientos funcionales

- **RF-M7-01** Inicio muestra la rutina de hoy, su duración estimada y número de ejercicios; si es descanso, lo indica.
- **RF-M7-02** Inicio muestra entrenos, series y volumen del periodo con su variación porcentual frente al periodo anterior.
- **RF-M7-03** Inicio muestra el volumen semanal de las últimas 8 semanas y las reps por día de la semana actual con variación.
- **RF-M7-04** Inicio muestra el peso corporal actual y lo que falta para la meta (datos de M8).
- **RF-M7-05** Estadísticas filtra por rango: 4 semanas, 3 meses, 6 meses, 1 año.
- **RF-M7-06** Estadísticas muestra totales (entrenos, volumen, tiempo) con variación frente al periodo anterior.
- **RF-M7-07** Estadísticas muestra una gráfica semanal de volumen, reps o series.
- **RF-M7-08** Estadísticas muestra series por músculo por semana contra un rango ideal de 10 a 20 y resalta los que quedan fuera (RN-08).
- **RF-M7-09** Estadísticas lista los 3 ejercicios con más volumen del rango.
- **RF-M7-10** Detalle de ejercicio muestra el 1RM estimado con su evolución (1M, 3M, 1A, Todo).
- **RF-M7-11** Detalle muestra récords: mayor peso, mejor serie (peso × reps), más reps y número de sesiones.
- **RF-M7-12** Detalle muestra las últimas 3 sesiones del ejercicio con sus series y volumen.

### Criterios de aceptación

- **CA-M7-01** Inicio carga en menos de 1,5 s en un teléfono de gama media con 4G y 2 años de datos.
- **CA-M7-02** Los totales de Estadísticas coinciden con la suma de las sesiones del rango (prueba con datos fijos).
- **CA-M7-03** El 1RM estimado coincide con la fórmula de RN-04 para cada serie registrada.
- **CA-M7-04** Un usuario sin entrenos ve estados vacíos con un botón para empezar, no gráficas en cero.

### Tareas

**Frontend**

- [ ] Inicio: tarjeta de hoy, tres métricas, rejilla de 30 días (M6), gráficas de volumen y reps, tarjeta de peso (M8), barra inferior
- [ ] Estadísticas: pestañas de rango y métrica, barras semanales, barras por músculo, lista de ejercicios
- [ ] Detalle de ejercicio: gráfica de 1RM, tarjetas de récords, historial
- [ ] Estados vacíos para usuarios nuevos

**Backend**

- [ ] Vistas materializadas o tablas resumen: `weekly_stats` y `exercise_stats` por usuario, actualizadas al cerrar cada sesión
- [ ] Funciones `get_dashboard()`, `get_stats(range, metric)`, `get_exercise_detail(exercise_id, range)`

**Base de datos**

- [ ] Tablas resumen e índices por `(user_id, week_start)` y `(user_id, exercise_id)`

**Integraciones**

- [ ] Ninguna

### Dependencias

Depende de M5 (series y récords), M6 (actividad diaria), M4 (rutina de hoy) y M8 (peso). Por eso Inicio se termina al final, aunque su esqueleto puede hacerse antes.

**\[Pregunta\]** Las tarjetas de Inicio (17 entrenos, 326 series, 359.7k lbs) no dicen el periodo. ¿Son de los últimos 30 días o de todo el historial? Se propone últimos 30 días frente a los 30 anteriores **\[Supuesto\]**.

**\[Pregunta\]** ¿El volumen de ejercicios de peso corporal cuenta como 0 o se usa el peso del usuario?

## M8 — Peso corporal y medidas

**Objetivo:** registrar peso y medidas en segundos y mostrar el avance hacia la meta de peso. **Pantallas:** Peso corporal — historial, Registrar peso, Medidas corporales.

### Flujos de usuario

1. **Registrar peso:** Perfil → Registrar (o Historial de peso → Registrar peso) → teclado numérico → unidad → fecha y hora → en ayunas → Guardar → Historial de peso.
2. **Ver evolución:** Inicio o Perfil → Peso corporal → gráfica con línea de meta, rango (1M, 3M, 6M, 1A), progreso a la meta y lista de registros.
3. **Medidas:** Perfil → una medida → elegir medida → ver gráfica de 6 meses → nueva medición con − / + → Guardar.

### Requerimientos funcionales

- **RF-M8-01** Registrar peso con un decimal, en lbs o kg, con teclado numérico propio y coma decimal.
- **RF-M8-02** Mostrar la diferencia con el registro anterior mientras se escribe.
- **RF-M8-03** Elegir fecha (hoy y los 3 días anteriores en el diseño) y hora del registro.
- **RF-M8-04** Marcar si el peso se tomó en ayunas.
- **RF-M8-05** Mostrar peso actual, cambio en el rango, gráfica con meta y lista de registros con su diferencia.
- **RF-M8-06** Mostrar el progreso a la meta: inicio, promedio de 7 días, meta y lo que falta.
- **RF-M8-07** Registrar medidas en pulgadas con un decimal: Pecho, Brazo, Cintura, Muslo, Hombros, Cadera.
- **RF-M8-08** Mostrar por medida el valor actual, el cambio en 6 meses, una gráfica de barras y los últimos registros.
- **RF-M8-09** Definir y cambiar la meta de peso.

### Criterios de aceptación

- **CA-M8-01** No se aceptan pesos fuera de 50–700 lbs (23–318 kg) **\[Supuesto\]** ni más de un decimal.
- **CA-M8-02** Un peso guardado aparece en Historial de peso, Perfil e Inicio sin recargar.
- **CA-M8-03** Cambiar la unidad en Registrar peso convierte el número escrito con un decimal de precisión.
- **CA-M8-04** El promedio de 7 días usa solo los registros de los últimos 7 días naturales.

### Tareas

**Frontend**

- [ ] Historial de peso con gráfica de línea, línea de meta, rangos y lista
- [ ] Registrar peso con teclado propio, selector de unidad, hoja de fecha y hora, switch de ayunas
- [ ] Medidas con chips, barras, stepper y lista

**Backend**

- [ ] Funciones `get_weight_summary(range)` (actual, cambio, promedio 7 días, progreso) y `get_measurement_series(type)`

**Base de datos**

- [ ] Tabla `body_weights` (valor en kg, fecha y hora, en ayunas)
- [ ] Tabla `body_measurements` (tipo, valor en cm, fecha)
- [ ] Columna `weight_goal_kg` en `profiles`

**Integraciones**

- [ ] Ninguna en v1. **\[Pregunta\]** ¿Importar el peso desde básculas inteligentes o Apple Health en el futuro?

### Dependencias

Depende de M1 (peso inicial y unidades). M2 y M7 muestran sus datos.

**\[Pregunta\]** Ninguna pantalla permite fijar la meta de peso (170 lbs en el diseño). ¿Se pide en el onboarding, en Ajustes o en Historial de peso?

**\[Pregunta\]** Las medidas están solo en pulgadas. ¿Deben seguir la unidad elegida (cm con kg)? Se propone que sí **\[Supuesto\]**.

**\[Pregunta\]** ¿Se pueden editar o borrar registros de peso y medidas?

## Requerimientos no funcionales

Los valores numéricos son objetivos propuestos **\[Supuesto\]**; el equipo debe confirmarlos antes de cerrar el alcance.

| ID | Categoría | Requerimiento | Cómo se verifica |
| --- | --- | --- | --- |
| RNF-01 | Plataforma | PWA instalable que funciona en Safari iOS 16.4+ y Chrome Android 110+; diseño para 360–430 px de ancho y usable hasta 1280 px. | Pruebas manuales en iPhone y Android reales; Playwright en viewport 390×844 |
| RNF-02 | Rendimiento | LCP < 2,5 s e INP < 200 ms en 4G de gama media; bundle inicial < 200 KB gzip. | Lighthouse en CI y Vercel Speed Insights |
| RNF-03 | Fiabilidad sin conexión | El entreno en curso, el registro de peso y la consulta de rutinas funcionan sin red; los cambios se sincronizan sin duplicados al volver. | Prueba con modo avión (CA-M5-02) |
| RNF-04 | Seguridad | RLS activa en todas las tablas; ninguna clave de servicio en el cliente; HTTPS; sesiones con cookies httpOnly. | Revisión de políticas y `supabase db lint` en CI |
| RNF-05 | Privacidad | Exportación y eliminación completas de los datos del usuario; registro de aceptación de términos. **\[Pregunta\]** ¿Qué ley aplica (Panamá, Ley 81 de 2019; GDPR si hay usuarios en la UE)? | CA-M2-03 y CA-M2-04 |
| RNF-06 | Accesibilidad | WCAG 2.2 AA: contraste 4,5:1, objetivos táctiles ≥ 44 px, controles con etiqueta y uso completo con VoiceOver. | axe en CI y prueba manual con VoiceOver |
| RNF-07 | Disponibilidad | 99,5 % mensual, la que ofrecen Vercel y Supabase en planes Pro. | Panel de estado de los proveedores |
| RNF-08 | Respaldo | Copias diarias con restauración a un punto en el tiempo de 7 días. | Plan Pro de Supabase con PITR |
| RNF-09 | Escalabilidad | Soportar 10.000 usuarios activos y 2 años de historial por usuario sin degradar Inicio (CA-M7-01). **\[Pregunta\]** ¿Cuántos usuarios se esperan en el primer año? | Prueba de carga con datos sintéticos |
| RNF-10 | Idioma y formato | Español; fechas, horas (a. m. / p. m.) y números con formato local; preparado para traducir (textos en archivos de mensajes). | Revisión de textos |
| RNF-11 | Mantenibilidad | TypeScript estricto, tipos generados del esquema, migraciones versionadas, cobertura ≥ 80 % en cálculos (1RM, volumen, rachas). | CI bloquea el merge si falla |
| RNF-12 | Observabilidad | Errores de cliente y servidor en Sentry con alerta; métricas de uso básicas sin datos personales. | Panel de Sentry |
| RNF-13 | Diseño | Tema oscuro fiel al canvas de diseño (fondo #000, tarjetas #161618, Inter). **\[Pregunta\]** ¿Hace falta tema claro? | Revisión visual contra el diseño |

## Reglas de negocio

Estas reglas valen para varios módulos y deben vivir en un solo lugar del código (funciones SQL o un paquete compartido) para que Inicio, Estadísticas y Resumen den siempre las mismas cifras.

- **RN-01 Sugerencia de programa** **\[Supuesto\]**: fuerza como objetivo → Fuerza 5×5; 3 días → Full Body; 4 días → Upper / Lower; 5 a 7 días → Push · Pull · Legs. El nivel ajusta series y reps, no el programa. Debe validarlo un entrenador.
- **RN-02 Volumen**: suma de peso × reps de las series completadas. Las series no marcadas no cuentan.
- **RN-03 Récords personales** por ejercicio: mayor peso levantado, mejor serie (peso × reps), más reps con un mismo peso y mejor 1RM estimado. Solo cuentan series completadas y se comparan con todo el historial anterior.
- **RN-04 1RM estimado** con la fórmula de Epley **\[Supuesto\]**, solo para series de 1 a 12 reps:

```latex
1RM = peso \times \left(1 + \frac{reps}{30}\right)
```

- **RN-05 Duración estimada de una rutina** **\[Supuesto\]**: por cada serie, 45 s de trabajo más su descanso, redondeado a múltiplos de 5 min.
- **RN-06 Racha**: semanas consecutivas, hasta la actual, en las que se cumplió la meta semanal. **\[Pregunta\]** ¿Basta con 1 entreno por semana para mantener la racha?
- **RN-07 Últimos 30 días**: cada día es *entrenado* (al menos una sesión guardada), *perdido* (día de entreno del programa sin sesión), *descanso* (día libre del programa) u *hoy*.
- **RN-08 Series por músculo**: series completadas en la semana, asignadas al músculo principal del ejercicio. Rango ideal 10 a 20; fuera de él se resalta en naranja.
- **RN-09 Unicidad**: un solo programa activo y un solo entreno en curso por usuario.
- **RN-10 Unidades**: se guarda siempre en kg y cm; se convierte al mostrar (1 kg = 2,20462 lbs; 1 in = 2,54 cm) con un decimal.
- **RN-11 Día y semana**: "hoy" y las semanas se calculan en la zona horaria del usuario. La semana va de lunes a domingo **\[Supuesto\]**. **\[Pregunta\]** El calendario del Historial empieza en domingo y el editor de rutinas en lunes: hay que unificarlo.
- **RN-12 Meta semanal**: igual a los días por semana elegidos en el onboarding o los del programa activo.
- **RN-13 "Anterior"** en el entreno: valores de la misma serie (por posición) en la última sesión completada que incluyó ese ejercicio; si no hay, se muestra "—".
- **RN-14 Descanso**: al completar una serie empieza el descanso del ejercicio en la rutina o, si no tiene, el descanso por defecto de Ajustes.
- **RN-15 Conservación del historial**: borrar una rutina, un programa o un ejercicio propio nunca borra sesiones pasadas; esos elementos se archivan.

## Orden de desarrollo

Se propone construir en 6 fases siguiendo las dependencias entre módulos: primero el acceso, luego el plan, después el entreno (el corazón de la app) y al final el progreso, que solo tiene sentido con datos reales. Cada fase arranca cuando sus preguntas bloqueantes están resueltas.

&#91;embedded content: plan por fases · 6 fases y sus condiciones de inicio\]

Las duraciones no se estiman aquí porque dependen del tamaño del equipo **\[Pregunta\]**. La Fase 3 es la de más riesgo técnico por el modo sin conexión y conviene empezar a prototiparla en paralelo con la Fase 2.

### Dependencias entre módulos

| Módulo | Necesita antes | Lo usan después |
| --- | --- | --- |
| M1 Autenticación y onboarding | — (el paso Plan listo necesita M4) | Todos |
| M2 Perfil y ajustes | M1 | M5 (descanso por defecto), todos (unidades) |
| M3 Biblioteca de ejercicios | M1 | M4, M5 |
| M4 Rutinas y programas | M1, M3 | M1, M2, M5, M6, M7 |
| M5 Entreno en vivo | M3, M4 | M6, M7 |
| M6 Historial | M5 | M2, M7 |
| M7 Estadísticas e Inicio | M4, M5, M6, M8 | — |
| M8 Peso y medidas | M1 | M2, M7 |

## Supuestos y preguntas pendientes

Hay 26 puntos registrados: 24 abiertos y 2 resueltos por el dataset de ejercicios (P-04 y P-05). Los marcados como bloqueantes deben resolverse antes de empezar la fase en la que caen; el resto puede avanzar con la propuesta indicada.

| # | Pregunta | Módulo | Propuesta mientras se decide | Bloquea |
| --- | --- | --- | --- | --- |
| P-01 | ¿Dónde se crea la cuenta (correo y contraseña) en el registro? No hay pantalla. | M1 | Añadir "Crea tu cuenta" antes de Plan listo; guardar el onboarding en el dispositivo hasta entonces | Fase 1 |
| P-02 | ¿La regla de sugerencia de programa (RN-01) es correcta? | M1, M4 | Usar RN-01 y que la valide un entrenador | Fase 2 |
| P-03 | ¿Hace falta un panel web para administrar el catálogo? | Roles | Supabase Studio y el script de importación en v1 | No |
| P-04 | **Resuelta.** Fuente del catálogo de ejercicios | M3 | exercises-dataset: 1.324 ejercicios con pasos en español, miniatura y GIF | — |
| P-05 | **Resuelta.** Músculos secundarios por ejercicio | M3, M7 | El dataset trae `target` y `secondary_muscles` | — |
| P-06 | ¿Las rutinas de un programa se copian al usuario o quedan bloqueadas? | M4 | Copiarlas y permitir editarlas | Fase 2 |
| P-07 | ¿Qué pasa al terminar un programa? | M4 | Marcarlo completado y sugerir repetir o cambiar | No |
| P-08 | ¿Progresión automática de cargas? | M4, M5 | Fuera de v1; se precarga lo anterior (RN-13) | No |
| P-09 | ¿Se puede empezar un entreno vacío, sin rutina? | M5 | No en v1 | No |
| P-10 | ¿Cómo avisar el fin del descanso con la PWA en segundo plano en iPhone? | M5 | Recalcular al volver + notificación local si está permitida | Fase 3 |
| P-11 | ¿Se pueden editar, borrar o registrar a posteriori entrenos pasados? | M6 | si | No |
| P-12 | ¿Qué periodo usan las métricas de Inicio? | M7 | Últimos 30 días frente a los 30 anteriores | No |
| P-13 | ¿Los ejercicios de peso corporal suman volumen? | M5, M7 | No suman (volumen 0); sí cuentan series y reps | No |
| P-14 | ¿Dónde se fija la meta de peso? | M8 | Paso opcional en Onboarding 2 y edición en Historial de peso | Fase 4 |
| P-15 | ¿Las medidas siguen la unidad elegida? | M8 | Sí: cm con kg, in con lbs | No |
| P-16 | ¿Se pueden editar o borrar registros de peso y medidas? | M8 | Sí, deslizando sobre el registro | No |
| P-17 | ¿Respaldo por correo para recordatorios? | M2 | Solo Web Push en v1 | No |
| P-18 | ¿La racha exige cumplir la meta semanal o basta un entreno? | M6 | Cumplir la meta semanal | No |
| P-19 | ¿La semana empieza en lunes o en domingo? | Todos | el usuario elije | Fase 2 |
| P-20 | ¿Qué marco legal de privacidad aplica? | RNF-05 | Ley 81 de 2019 de Panamá; revisión legal antes de publicar | Lanzamiento |
| P-21 | ¿Cuántos usuarios se esperan el primer año? | RNF-09 | 10.000 activos para dimensionar planes | No |
| P-22 | ¿Hace falta tema claro o publicar en tiendas? | RNF-13 | Solo tema oscuro y PWA en v1 | No |
| P-23 | ¿Se obtiene licencia de Gym visual para usar sus imágenes y GIF en Stak? | M3 | Pedirla ya; si no llega a tiempo, lanzar el catálogo solo con texto | Lanzamiento |
| P-24 | ¿Cómo se traducen al español los 1.324 nombres (el dataset solo los trae en inglés)? | M3 | Traducción asistida y revisión manual de los ejercicios de los programas; el resto muestra el nombre en inglés(el dataset trae EN y ESP) | Fase 2 |
| P-25 | El dataset tiene Cardio y equipos que el diseño no muestra (kettlebell, con lastre, fitball, otro). ¿Se ajustan Biblioteca y Crear ejercicio? | M3 | Añadir el chip Cardio y esas opciones de equipo | No |
| P-26 | ¿Dónde se muestra el GIF de técnica? El diseño no tiene espacio. | M3 | En la tarjeta Técnica de Opciones de ejercicio, sobre los pasos, una pequeña preview en la listas dentro de las rutinas | No |

**Supuestos técnicos adicionales:** valores de RNF, límite de 10 series por ejercicio, rango de peso válido (CA-M8-01), fórmula de Epley (RN-04), duración estimada (RN-05) y existencia del rol administrador.
