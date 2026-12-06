// Miniaturas y GIF de los ejercicios (© Gym visual, 180×180). Solo se muestran si se activa
// NEXT_PUBLIC_EXERCISE_MEDIA=1 y se han copiado con `npm run media` (ver scripts/copy-media.mjs).
export const MEDIA_ENABLED = process.env.NEXT_PUBLIC_EXERCISE_MEDIA === "1";
export const MEDIA_SIZE = 180;
export const MEDIA_ATTRIBUTION = "© Gym visual — gymvisual.com";

export const thumbUrl = (key: string) => `/media/img/${key}.jpg`;
export const gifUrl = (key: string) => `/media/gif/${key}.gif`;
