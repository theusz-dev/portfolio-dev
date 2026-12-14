import { getProfile } from "@/content/portfolio";
import { hasLocale, defaultLocale, locales } from "@/i18n/config";
import { getDictionary } from "@/i18n/dictionaries";
import { authorName } from "@/i18n/metadata";
import { ogContentType, ogImage, ogSize } from "@/lib/og";

// Preview for the home page and every page below it without its own image.
export const alt = "Matheus Fernandes — Desenvolvedor Full Stack (web e mobile)";
export const size = ogSize;
export const contentType = ogContentType;

export function generateStaticParams() {
  return locales.map((lang) => ({ lang }));
}

export default async function Image({ params }: { params: Promise<{ lang: string }> }) {
  const { lang: raw } = await params;
  const lang = hasLocale(raw) ? raw : defaultLocale;
  const profile = getProfile(lang);
  return ogImage({
    kicker: getDictionary(lang).meta.og.portfolio,
    title: authorName,
    subtitle: `${profile.role} · ${profile.roleScope} — Flutter, React, Next.js, TypeScript`,
    footer: `${profile.location} · ${profile.availability}`,
  });
}
