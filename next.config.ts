import withSerwistInit from "@serwist/next";
import type { NextConfig } from "next";
import pkg from "./package.json";

const nextConfig: NextConfig = {
  // Permite compilar en otra carpeta sin pisar la del servidor de desarrollo.
  distDir: process.env.NEXT_DIST_DIR || ".next",
  env: { NEXT_PUBLIC_APP_VERSION: pkg.version },
};

// El service worker solo se genera al compilar para producción.
const withSerwist = withSerwistInit({
  swSrc: "src/app/sw.ts",
  swDest: "public/sw.js",
  disable: process.env.NODE_ENV === "development",
  // Recargar al volver la red borraría lo que se esté escribiendo.
  reloadOnOnline: false,
});

export default withSerwist(nextConfig);
