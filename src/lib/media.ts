// Miniaturas y GIF de los ejercicios (© Gym visual, 180×180, con atribución). Viven en public/media
// (se copian con `npm run media`) y solo se muestran con NEXT_PUBLIC_EXERCISE_MEDIA=1.
export const MEDIA_ENABLED = process.env.NEXT_PUBLIC_EXERCISE_MEDIA === "1";
export const MEDIA_SIZE = 180;
export const MEDIA_ATTRIBUTION = "© Gym visual — gymvisual.com";

export const thumbUrl = (key: string) => `/media/img/${key}.jpg`;
export const gifUrl = (key: string) => `/media/gif/${key}.gif`;
