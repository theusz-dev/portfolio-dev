import { getProfile } from "@/content/portfolio";
import { defaultLocale, hasLocale, locales } from "@/i18n/config";
import { authorName } from "@/i18n/metadata";
import { getPost, postParams } from "@/lib/blog/posts";
import { ogContentType, ogImage, ogSize } from "@/lib/og";
import { COLLECTION, strings } from "../_strings";

export const alt = "Artigo de Matheus Fernandes";
export const size = ogSize;
export const contentType = ogContentType;

export function generateStaticParams() {
  return locales.flatMap((lang) => postParams(COLLECTION, lang).map(({ slug }) => ({ lang, slug })));
}

export default async function Image({ params }: { params: Promise<{ lang: string; slug: string }> }) {
  const { lang: raw, slug } = await params;
  const lang = hasLocale(raw) ? raw : defaultLocale;
  const post = getPost(COLLECTION, lang, slug);
  return ogImage({
    kicker: strings[lang].name,
    title: post?.title ?? strings[lang].name,
    subtitle: post?.description,
    footer: `${authorName} · ${getProfile(lang).role}`,
  });
}
