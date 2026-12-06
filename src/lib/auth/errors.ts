// Motivos de Supabase Auth que la persona puede resolver. Ninguno revela si el correo ya
// tiene cuenta; el resto cae en el mensaje genérico.
const SIGN_UP_ERRORS: Record<string, string> = {
  email_address_invalid: "Ese correo no puede recibir mensajes. Usa una dirección real.",
  email_address_not_authorized: "Todavía no podemos enviar correos a esa dirección. Prueba con otra.",
  over_email_send_rate_limit: "Se alcanzó el límite de correos de confirmación. Inténtalo de nuevo en una hora.",
  over_request_rate_limit: "Demasiados intentos. Espera unos minutos.",
  weak_password: "Esa contraseña es demasiado débil. Elige otra.",
};

export const signInErrorMessage = (code: string | undefined) =>
  code === "email_not_confirmed"
    ? "Confirma tu correo con el enlace que te enviamos antes de iniciar sesión."
    : "Correo o contraseña incorrectos.";

export const signUpErrorMessage = (code: string | undefined) =>
  SIGN_UP_ERRORS[code ?? ""] ?? "No se pudo crear la cuenta. Revisa los datos o inicia sesión.";
