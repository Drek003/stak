/** Quién abre la app: una sesión conocida, la copia del dispositivo sin conexión, o nadie. */
export type SessionState = { userId: string } | "device-copy" | "signed-out";

interface SessionResult {
  data: { session: { user: { id: string } } | null };
  error: unknown;
}

const WAIT_MS = 1500;
const WAIT_OFFLINE_MS = 300;

/**
 * Con el token vencido y sin red, la librería de sesión reintenta unos 30 s y responde
 * "sin sesión" aunque siga guardada. Si hay copia en el dispositivo no se la hace esperar
 * ni se la saca de la app por eso: en el gimnasio sin señal hay que poder entrenar.
 */
export async function sessionState(
  getSession: () => Promise<SessionResult>,
  { hasCopy, online, isNetworkError }: { hasCopy: boolean; online: boolean; isNetworkError: (error: unknown) => boolean },
): Promise<SessionState> {
  const request = getSession();
  let timer: ReturnType<typeof setTimeout> | undefined;
  const result = hasCopy
    ? await Promise.race([
        request,
        new Promise<null>((resolve) => {
          timer = setTimeout(() => resolve(null), online ? WAIT_MS : WAIT_OFFLINE_MS);
        }),
      ])
    : await request;
  clearTimeout(timer);

  if (result?.data.session) return { userId: result.data.session.user.id };
  const unreachable = result === null || isNetworkError(result.error);
  return hasCopy && unreachable ? "device-copy" : "signed-out";
}
