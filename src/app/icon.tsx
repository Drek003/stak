import { appIcon } from "./app-icon";

export function generateImageMetadata() {
  return [32, 192, 512].map((size) => ({
    id: String(size),
    size: { width: size, height: size },
    contentType: "image/png",
  }));
}

export default function Icon({ id }: { id: string }) {
  return appIcon(Number(id));
}
