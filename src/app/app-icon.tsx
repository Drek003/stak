import { ImageResponse } from "next/og";

/** Logo de la pantalla de bienvenida, a cualquier tamaño. */
export function appIcon(size: number) {
  return new ImageResponse(
    (
      <div style={{ width: "100%", height: "100%", display: "flex", alignItems: "center", justifyContent: "center", background: "#F5F5F7" }}>
        <svg width={size * 0.6} height={size * 0.6} viewBox="0 0 24 24" fill="none" stroke="#0A0A0A" strokeWidth="2.4" strokeLinecap="round">
          <path d="M6 7v10M3 9v6M18 7v10M21 9v6M6 12h12" />
        </svg>
      </div>
    ),
    { width: size, height: size },
  );
}
