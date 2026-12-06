import { readFile } from "node:fs/promises";
import { join } from "node:path";

const backgroundImageLimit = 8 * 1024 * 1024;

function toArrayBuffer(buffer: Buffer): ArrayBuffer {
  return Uint8Array.from(buffer).buffer;
}

export async function getOgFonts() {
  const [regular, bold] = await Promise.all([
    readFile(join(process.cwd(), "public/fonts/IBMPlexSansArabic-Regular.ttf")),
    readFile(join(process.cwd(), "public/fonts/IBMPlexSansArabic-Bold.ttf")),
  ]);

  return [
    { name: "IBM Plex Sans Arabic", data: toArrayBuffer(regular), weight: 400 as const, style: "normal" as const },
    { name: "IBM Plex Sans Arabic", data: toArrayBuffer(bold), weight: 700 as const, style: "normal" as const },
  ];
}

export function satoriText(value: string, rightToLeft: boolean): string {
  if (!rightToLeft || !/[\u0600-\u06ff]/i.test(value)) return value;

  // Satori lays out Arabic words in reverse order, so preserve each word and reverse their sequence.
  return value.trim().split(/\s+/).reverse().join(" ");
}

export async function loadOgBackgroundImage(source: string | null | undefined) {
  if (!source) return null;

  let url: URL;
  try {
    url = new URL(source);
  } catch {
    return null;
  }
  if (url.protocol !== "https:" && url.protocol !== "http:") return null;

  try {
    const response = await fetch(url, {
      headers: { Accept: "image/png,image/jpeg,image/webp" },
      signal: AbortSignal.timeout(5000),
    });
    const contentType = response.headers.get("content-type")?.split(";")[0].trim().toLowerCase();
    const contentLength = Number(response.headers.get("content-length"));

    if (
      !response.ok ||
      !contentType ||
      !["image/png", "image/jpeg", "image/webp"].includes(contentType) ||
      (Number.isFinite(contentLength) && contentLength > backgroundImageLimit)
    ) {
      console.warn("Could not load OG background image; using the branded fallback.");
      return null;
    }

    const image = Buffer.from(await response.arrayBuffer());
    if (image.byteLength > backgroundImageLimit) {
      console.warn("OG background image exceeded the size limit; using the branded fallback.");
      return null;
    }

    return `data:${contentType};base64,${image.toString("base64")}`;
  } catch (error) {
    console.warn("Could not load OG background image; using the branded fallback.", error);
    return null;
  }
}
