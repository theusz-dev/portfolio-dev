import { getProfile } from "@/content/portfolio";
import { defaultLocale, hasLocale, locales } from "@/i18n/config";
import { getDictionary } from "@/i18n/dictionaries";
import { authorName } from "@/i18n/metadata";
import { ogContentType, ogImage, ogSize } from "@/lib/og";

export const alt = "Currículo de Matheus Fernandes, desenvolvedor full stack";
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
    kicker: getDictionary(lang).sections.resume,
    title: authorName,
    subtitle: `${profile.role} · ${profile.yearsExperience} — Flutter, React, Next.js, TypeScript, Python, Laravel`,
    footer: `${profile.location} · ${profile.availability}`,
  });
}
