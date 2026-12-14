import type { Metadata } from "next";
import { defaultLocale, href, htmlLang, locales, type Locale } from "./config";

const fallbackSiteUrl = "https://www.theusz.dev";

export const siteUrl = new URL(process.env.NEXT_PUBLIC_SITE_URL ?? fallbackSiteUrl);

/** Shown as the site name in link previews and search results. */
export const siteName = "theusz.dev";

/** The name people search for; every page title ends with it. */
export const authorName = "Matheus Fernandes";

/** Absolute URL of a path on this site. */
export const absoluteUrl = (path: string) => new URL(path, siteUrl).toString();

/** `pt-BR` → `pt_BR`, the format Open Graph expects. */
export const ogLocale = (lang: Locale) => htmlLang[lang].replace("-", "_");

/** Canonical URL and `hreflang` links for a page that exists in every language. */
export function alternates(lang: Locale, path = "/"): Metadata["alternates"] {
  const languages: Record<string, string> = {};
  for (const locale of locales) languages[htmlLang[locale]] = href(locale, path);
  languages["x-default"] = href(defaultLocale, path);
  return { canonical: href(lang, path), languages };
}

/**
 * Title, description, canonical/hreflang and link-preview tags for a page that
 * exists in every language. The preview image comes from the nearest
 * `opengraph-image` file, so it isn't set here.
 */
export function pageMetadata(options: {
  lang: Locale;
  path?: string;
  title: string;
  description: string;
  /** Shorter title for link previews (defaults to `title`). */
  socialTitle?: string;
  type?: "website" | "profile";
}): Metadata {
  const { lang, path = "/", title, description, socialTitle = title, type = "website" } = options;
  return {
    title,
    description,
    alternates: alternates(lang, path),
    openGraph: {
      type,
      siteName,
      title: socialTitle,
      description,
      url: href(lang, path),
      locale: ogLocale(lang),
      alternateLocale: locales.filter((locale) => locale !== lang).map(ogLocale),
      ...(type === "profile" ? { firstName: "Matheus", lastName: "Fernandes", username: "theusz" } : {}),
    },
    twitter: { card: "summary_large_image", title: socialTitle, description, creator: "@theusdev_" },
  };
}
