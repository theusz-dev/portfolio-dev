import { getProjects, projectIds } from "@/content/projects";
import { defaultLocale, format, hasLocale, locales } from "@/i18n/config";
import { getDictionary } from "@/i18n/dictionaries";
import { authorName } from "@/i18n/metadata";
import { ogContentType, ogImage, ogSize } from "@/lib/og";

export const alt = "Projeto de Matheus Fernandes, desenvolvedor full stack";
export const size = ogSize;
export const contentType = ogContentType;

export function generateStaticParams() {
  return locales.flatMap((lang) => projectIds.map((id) => ({ lang, id })));
}

export default async function Image({ params }: { params: Promise<{ lang: string; id: string }> }) {
  const { lang: raw, id } = await params;
  const lang = hasLocale(raw) ? raw : defaultLocale;
  const project = getProjects(lang).find((p) => p.id === id);
  const t = getDictionary(lang).meta.og;
  return ogImage({
    kicker: t.project,
    title: project?.title ?? authorName,
    subtitle: project?.summary,
    footer: format(t.by, { name: authorName }),
  });
}
