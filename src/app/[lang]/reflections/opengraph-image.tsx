import { defaultLocale, hasLocale, locales } from "@/i18n/config";
import { authorName } from "@/i18n/metadata";
import { ogContentType, ogImage, ogSize } from "@/lib/og";
import { strings } from "./_strings";

export const alt = "Blog de Matheus Fernandes";
export const size = ogSize;
export const contentType = ogContentType;

export function generateStaticParams() {
  return locales.map((lang) => ({ lang }));
}

export default async function Image({ params }: { params: Promise<{ lang: string }> }) {
  const { lang: raw } = await params;
  const lang = hasLocale(raw) ? raw : defaultLocale;
  const t = strings[lang];
  return ogImage({ kicker: "Blog", title: t.name, subtitle: t.description, footer: authorName });
}
