// Service worker (RNF-03): la app y el catálogo quedan en el dispositivo.
// Los datos de la persona no pasan por aquí: viven en IndexedDB y se sincronizan aparte.
import { NetworkFirst, Serwist, type PrecacheEntry, type SerwistGlobalConfig } from "serwist";

declare global {
  interface WorkerGlobalScope extends SerwistGlobalConfig {
    __SW_MANIFEST: (PrecacheEntry | string)[] | undefined;
  }
}

declare const self: ServiceWorkerGlobalScope;

const PAGES = "paginas";

// Las pantallas son iguales para todos (los datos se pintan en el navegador), así que se
// pueden guardar. Los parámetros (?id=) no cambian el HTML.
const OFFLINE_ROUTES = [
  "/", "/rutinas", "/rutinas/editar", "/perfil", "/perfil/editar", "/ejercicios", "/ejercicios/nuevo",
  "/ejercicios/detalle", "/entreno", "/entreno/resumen", "/historial", "/historial/editar",
  "/estadisticas", "/peso", "/peso/registrar", "/medidas", "/ajustes", "/legal",
];

const cacheable = (response: Response) => response.ok && !response.redirected;

const serwist = new Serwist({
  precacheEntries: self.__SW_MANIFEST,
  skipWaiting: true,
  clientsClaim: true,
  runtimeCaching: [
    {
      matcher: ({ request, sameOrigin }) => sameOrigin && request.mode === "navigate",
      handler: new NetworkFirst({
        cacheName: PAGES,
        networkTimeoutSeconds: 3,
        matchOptions: { ignoreSearch: true, ignoreVary: true },
        plugins: [{ cacheWillUpdate: async ({ response }) => (cacheable(response) ? response : null) }],
      }),
    },
  ],
});

/** Guarda las pantallas que aún no se han visitado. Se pide con la sesión ya iniciada. */
async function warm() {
  const cache = await caches.open(PAGES);
  await Promise.all(
    OFFLINE_ROUTES.map(async (route) => {
      try {
        const response = await fetch(route, { credentials: "same-origin" });
        if (cacheable(response)) await cache.put(route, response);
      } catch {
        // Sin red: se conserva lo que ya hubiera.
      }
    }),
  );
}

self.addEventListener("message", (event) => {
  if (event.data?.type === "WARM") event.waitUntil(warm());
});

serwist.addEventListeners();
