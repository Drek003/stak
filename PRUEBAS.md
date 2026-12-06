# Guía de pruebas manuales de Stak

Unos 30–40 minutos. Haz las secciones en orden: cada una deja datos que usa la siguiente, y borrar la cuenta va al final.

## 0. Preparar (una sola vez)

En el panel de Supabase, en el proyecto de Stak (`gjfuogexzeecnyaakzcg`):

1. **Authentication → URL Configuration → Redirect URLs:** añade `http://localhost:3000/**`.
2. **Correo.** Usa una dirección real: Supabase rechaza las inventadas. Su correo integrado solo envía a miembros de tu organización de Supabase y admite muy pocos envíos por hora. Elige una opción:
   - registrarte con el correo de tu cuenta de Supabase, o
   - desactivar temporalmente **Confirm email** (Authentication → Sign In / Providers → Email). Vuelve a activarlo antes de publicar.

Arranca la app:

```powershell
cd "C:\Users\derek\OneDrive\Documentos\Proyectos\GYM-APP\Stak"
```

```powershell
npm.cmd run dev
```

Abre http://localhost:3000 en Chrome o Edge, pulsa F12 y activa la vista de móvil (Ctrl+Shift+M), por ejemplo 375 × 812. Si la terminal indica otro puerto (3001), cierra lo que esté usando el 3000 y vuelve a arrancar.

## 1. Registro y onboarding

- [ ] En Bienvenida, **Empezar** lleva a «Cuéntanos sobre ti».
- [ ] Cambia entre `lbs / ft` y `kg / cm`: los valores se convierten y vuelven igual.
- [ ] Avanza y vuelve atrás: lo respondido se conserva.
- [ ] Cierra la pestaña a mitad del onboarding y vuelve a abrir la app: retomas en el mismo paso.
- [ ] En «Crea tu cuenta», regístrate. Si pide confirmar el correo, abre el enlace **en el mismo navegador**.
- [ ] «Tu plan está listo» muestra el programa según tus respuestas (6 días → Push · Pull · Legs; 4 → Upper / Lower; 3 → Full Body; objetivo fuerza → Fuerza 5×5).
- [ ] **Ir a mi plan** abre Inicio.

**Si el registro falla:**

- «Ese correo no puede recibir mensajes»: Supabase no acepta esa dirección; usa otra real.
- «Se alcanzó el límite de correos»: espera una hora o desactiva **Confirm email**.
- «No se pudo crear la cuenta…»: si ya te habías registrado con ese correo, prueba **Iniciar sesión**. Si no, mira el motivo en Supabase → Logs → Auth.

## 2. Entreno en vivo

- [ ] En Inicio, **Empezar entreno**. Si hoy es descanso en tu programa, empieza una rutina desde Rutinas.
- [ ] Escribe peso y repeticiones y marca la serie: empieza el descanso y suena al terminar.
- [ ] −15 / +15 ajustan el descanso; tocando el temporizador se salta.
- [ ] Marcar una serie sin datos muestra un aviso.
- [ ] Añade y quita una serie.
- [ ] En **Opciones**: mira la técnica, escribe una nota, cambia el ejercicio por una alternativa y quita otro.
- [ ] **Recarga la página a mitad del entreno:** sigue donde estaba.
- [ ] Termina con **Terminar y guardar**. En el resumen, el volumen es la suma de peso × reps de las series marcadas.
- [ ] Elige el esfuerzo y **Guardar entreno**.
- [ ] Repite la misma rutina: aparece «Anterior» con los valores de antes. Sube el peso de una serie: el resumen muestra un récord.
- [ ] Empieza otro y usa **Descartar entreno** (dos toques): no aparece en el historial.

## 3. Rutinas, programas y ejercicios

- [ ] **Mis rutinas:** crea una rutina, agrega varios ejercicios, cambia series, reps y descanso, y reordena arrastrando.
- [ ] Edítala, guarda y comprueba que los cambios se mantienen al recargar.
- [ ] Elimínala: tus entrenos anteriores siguen en el historial.
- [ ] Cada rutina y el editor muestran la miniatura de cada ejercicio; al tocarla en el editor se abre una vista previa con el GIF (sin perder lo que estás editando).
- [ ] **Programas:** activa otro programa; sustituye las rutinas del anterior y conserva las tuyas.
- [ ] **Desactivar:** en Mis rutinas (o dentro del programa) toca **Desactivar** y confirma. Te quedas sin programa activo y sin activar otro; las rutinas de un programa del catálogo pasan a ser tuyas.
- [ ] **Programa propio:** en Programas toca **Crear mi programa**, ponle nombre y duración, guarda y agrega rutinas (cada una con sus días). Actívalo: sus rutinas aparecen en Mis rutinas. Desactívalo: se guardan dentro del programa. En el editor de una rutina suelta, el campo **Programa** la asigna a un programa propio (esa sí se mueve).
- [ ] Dentro de un programa propio toca **Agregar rutinas que ya tengo**: elige una o varias. Se copian al programa y la original no cambia: al desactivar el programa, tus rutinas siguen en Mis rutinas. Con el programa activo, sus rutinas salen resaltadas con la etiqueta PROGRAMA para distinguirlas de las sueltas.
- [ ] Al empezar un entreno, el ejercicio actual muestra su miniatura (tócala para ver el GIF) y la lista «Siguiente» muestra la de cada ejercicio.
- [ ] Elimina el programa propio: se archiva con sus rutinas y el historial no cambia.
- [ ] **Ejercicios:** busca «sentadilla» y «squat».
- [ ] Abre **Todos los equipos** y **Todos los músculos**: elige uno o varios (por ejemplo Mancuernas + Bíceps). El botón dice cuántos resultados habrá; **Quitar filtros** los limpia.
- [ ] En **Ajustes → Idioma**, cambia a English: los nombres de los ejercicios pasan a inglés en la biblioteca, el entreno y el historial. El resto de la app sigue en español.
- [ ] Cada ejercicio muestra su miniatura; en el detalle aparece el GIF animado con «© Gym visual». Los filtros llevan un dibujo por músculo y por equipo.
- [ ] Crea un ejercicio propio, edítalo y bórralo.
- [ ] En el detalle de un ejercicio que hayas entrenado: 1RM estimado, récords e historial.

## 4. Historial y estadísticas

- [ ] Desde Inicio, **Últimos 30 días** abre el Historial; hoy aparece como entrenado.
- [ ] Toca un día pasado y registra un entreno olvidado. Quita las series que no hiciste.
- [ ] Edita ese entreno y después elimínalo.
- [ ] Desde la tarjeta **Volumen** de Inicio, abre Estadísticas y cambia rango y métrica.

La racha cuenta semanas en las que cumples la meta (por ejemplo, 6 entrenos). Con uno o dos entrenos de prueba, 0 es correcto.

## 5. Peso, medidas, perfil y ajustes

- [ ] Registra tu peso con el teclado propio. Cambia entre lbs y kg antes de guardar: el valor no se desvía.
- [ ] Registra otro con una fecha anterior y «En ayunas»; edítalo y elimínalo.
- [ ] Define una meta de peso y mira la barra de progreso.
- [ ] En Medidas, añade, edita y elimina una medición.
- [ ] Zonas: Cuello, Hombros, Pecho, Cintura, Cadera, Bíceps, Antebrazo, Muslo y Pantorrilla. En las cuatro últimas elige **Izquierdo** o **Derecho**: cada lado tiene su propio historial y debajo del valor ves el del otro lado.
- [ ] En Medidas, la gráfica de línea muestra la evolución por fecha; cambia el periodo (3M · 6M · 1A · Todo) y el cambio del encabezado se ajusta. En bíceps, antebrazo, muslo y pantorrilla se dibujan los dos lados con su leyenda.
- [ ] En "Todas las zonas" ves el último valor y el cambio de cada medida; tocar una fila abre esa zona.
- [ ] En Ajustes → **Medidas corporales** cambia entre cm (por defecto) e in: los valores y registros se convierten y el peso no cambia.
- [ ] En Perfil, cambia tu nombre y tu objetivo.
- [ ] En Ajustes, cambia a `kg`: todos los pesos se ven convertidos.
- [ ] Cambia el primer día de la semana y el descanso por defecto.
- [ ] **Exportar mis datos** descarga un CSV con tus registros.

El interruptor de recordatorio guarda la preferencia, pero **todavía no envía notificaciones**.

## 6. Sincronización y sesión

- [ ] Al final de Ajustes aparece «Todo está sincronizado.».
- [ ] Abre una ventana de incógnito e inicia sesión: ves tus rutinas, historial y peso.
- [ ] Cambia algo en una ventana, vuelve a la otra y recárgala: el cambio aparece.
- [ ] Un entreno **en curso** no pasa a la otra ventana (es lo previsto: se envía al terminarlo).
- [ ] **Cerrar sesión** lleva a Bienvenida; al entrar de nuevo están tus datos.
- [ ] Una contraseña incorrecta da un mensaje que no revela si el correo existe.
- [ ] **¿Olvidaste tu contraseña?** envía un enlace; ábrelo en el mismo navegador y pon una nueva. Depende del correo (ver sección 0).

## 7. Sin conexión

El modo sin conexión solo existe en la versión de producción. Usa otro puerto para no mezclarlo con el de desarrollo. Detén `npm run dev` (Ctrl+C) y ejecuta:

```powershell
npm.cmd run build
```

```powershell
npm.cmd start -- -p 3200
```

1. Abre http://localhost:3200 en Chrome o Edge. Si ya tenías sesión en el puerto 3000, entras directo a Inicio; si no, inicia sesión con correo y contraseña.
2. Entra en Inicio, espera unos 10 segundos y recarga una vez.
3. En F12 → Network, elige **Offline**.

- [ ] Navegas por Inicio, Rutinas, Perfil, Historial y la biblioteca.
- [ ] Haces un entreno completo, recargando a mitad.
- [ ] Registras un peso.
- [ ] Ajustes muestra cambios pendientes de sincronizar.
- [ ] Vuelve a **No throttling**: en unos segundos queda «Todo está sincronizado.» y no hay entrenos duplicados.

Los errores de red en la consola mientras estás sin conexión son normales.

## 8. Eliminar la cuenta (al final)

- [ ] Ajustes → **Eliminar cuenta** → confirmar. Vuelves a Bienvenida.
- [ ] Ya no puedes iniciar sesión con esa cuenta.

Es irreversible: usa una cuenta de prueba.

## Qué esperar que falte

No son errores: Apple y Google sin activar, textos legales con datos entre corchetes y sin notificaciones. La lista completa está en el [README](README.md).

Para probar en un teléfono real usa la versión publicada, https://stak-phi.vercel.app (la app necesita HTTPS). Los cambios nuevos llegan ahí cuando se suben a `main`.

## Cómo reportar un fallo

Anota la pantalla, los pasos, lo que esperabas y lo que pasó, y si puedes añade una captura y los errores en rojo de la consola (F12 → Console).
