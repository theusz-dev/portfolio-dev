import { ImageResponse } from "next/og";

/**
 * Link-preview images (Open Graph / X), 1200×630, in the site's look: black
 * sky, a few stars, Cormorant Garamond titles and IBM Plex Mono labels.
 * Rendered at build time by the `opengraph-image.tsx` files.
 */

export const ogSize = { width: 1200, height: 630 };
export const ogContentType = "image/png";

type Font = { name: string; data: ArrayBuffer; weight: 400 | 500; style: "normal" };

/**
 * Loads just the glyphs a card needs from Google Fonts (TTF, which the image
 * renderer understands). If the network fails the card still renders, in the
 * renderer's default sans-serif.
 */
async function googleFont(family: string, weight: number, text: string): Promise<ArrayBuffer | null> {
  try {
    const query = `family=${family.replace(/ /g, "+")}:wght@${weight}&text=${encodeURIComponent(text)}`;
    const css = await (await fetch(`https://fonts.googleapis.com/css2?${query}`)).text();
    const url = css.match(/src: url\((.+?)\) format\('(opentype|truetype)'\)/)?.[1];
    if (!url) return null;
    const response = await fetch(url);
    return response.ok ? await response.arrayBuffer() : null;
  } catch {
    return null;
  }
}

async function fonts(serifText: string, monoText: string): Promise<Font[]> {
  const [serif, mono] = await Promise.all([
    googleFont("Cormorant Garamond", 500, serifText),
    googleFont("IBM Plex Mono", 400, monoText),
  ]);
  const list: Font[] = [];
  if (serif) list.push({ name: "Serif", data: serif, weight: 500, style: "normal" });
  if (mono) list.push({ name: "Mono", data: mono, weight: 400, style: "normal" });
  return list;
}

// Fixed star field (x%, y%, size px, opacity), so every build draws the same sky.
const stars: [number, number, number, number][] = [
  [4, 40, 2, 0.6], [14, 78, 1.5, 0.45], [22, 30, 1, 0.5], [31, 88, 2, 0.35], [38, 8, 1.5, 0.6],
  [47, 64, 1, 0.3], [55, 18, 2.5, 0.8], [63, 84, 1.5, 0.4], [71, 40, 1, 0.45], [78, 10, 2, 0.55],
  [84, 70, 2.5, 0.7], [90, 26, 1.5, 0.5], [95, 52, 1, 0.4], [68, 58, 1.5, 0.3], [88, 90, 1, 0.35],
  [74, 22, 1, 0.4], [58, 92, 2, 0.3], [97, 8, 1.5, 0.6], [81, 46, 1, 0.3], [66, 6, 1, 0.5],
];

export type OgCard = {
  /** Small label above the title (e.g. "Projeto", "Engenharia"). */
  kicker: string;
  title: string;
  /** One or two lines under the title. */
  subtitle?: string;
  /** Bottom line, left (e.g. "Matheus Fernandes · Desenvolvedor Full Stack"). */
  footer: string;
};

export async function ogImage({ kicker, title, subtitle = "", footer }: OgCard) {
  const site = "theusz.dev";
  const titleSize = title.length > 48 ? 64 : title.length > 28 ? 80 : 104;
  // Uppercased here (not with CSS) so the font subset has the capitals it draws.
  const label = kicker.toLocaleUpperCase();
  const loaded = await fonts(title + subtitle, label + footer + site + "·→");
  const serif = loaded.some((f) => f.name === "Serif") ? "Serif" : undefined;
  const mono = loaded.some((f) => f.name === "Mono") ? "Mono" : undefined;

  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          flexDirection: "column",
          justifyContent: "space-between",
          padding: "64px 80px",
          background: "radial-gradient(ellipse at 70% 120%, #1c1c1c 0%, #050505 55%, #000 100%)",
          color: "#fafafa",
          position: "relative",
        }}
      >
        {stars.map(([x, y, size, opacity], i) => (
          <div
            key={i}
            style={{
              position: "absolute",
              left: `${x}%`,
              top: `${y}%`,
              width: size,
              height: size,
              borderRadius: size,
              background: "#fff",
              opacity,
              boxShadow: size > 2 ? "0 0 8px rgba(255,255,255,0.6)" : "none",
            }}
          />
        ))}

        <div style={{ display: "flex", justifyContent: "space-between", fontFamily: mono, fontSize: 24, letterSpacing: 4, color: "#a3a3a3" }}>
          <span>{label}</span>
          <span>{site}</span>
        </div>

        <div style={{ display: "flex", flexDirection: "column", gap: 24, maxWidth: 1000 }}>
          <div style={{ fontFamily: serif, fontWeight: 500, fontSize: titleSize, lineHeight: 1.02, letterSpacing: -1 }}>{title}</div>
          {subtitle && (
            <div style={{ fontFamily: serif, fontSize: 36, lineHeight: 1.25, color: "#d6d6d6", maxWidth: 960 }}>{subtitle}</div>
          )}
        </div>

        <div style={{ display: "flex", alignItems: "center", gap: 16, fontFamily: mono, fontSize: 24, color: "#b8b8b8" }}>
          <div style={{ width: 48, height: 1, background: "rgba(250,250,250,0.42)" }} />
          <span>{footer}</span>
        </div>
      </div>
    ),
    { ...ogSize, fonts: loaded },
  );
}
