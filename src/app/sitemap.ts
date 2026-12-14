import type { MetadataRoute } from "next";
import { projectIds } from "@/content/projects";
import { defaultLocale, href, htmlLang, locales } from "@/i18n/config";
import { siteUrl } from "@/i18n/metadata";
import { collections, getPosts } from "@/lib/blog/posts";

const absolute = (path: string) => new URL(path, siteUrl).toString();

/** `hreflang` alternates for a path that exists in the given languages. */
function languages(path: string, available: readonly (typeof locales)[number][] = locales) {
  const result: Record<string, string> = {};
  for (const locale of available) result[htmlLang[locale]] = absolute(href(locale, path));
  if (available.includes(defaultLocale)) result["x-default"] = absolute(href(defaultLocale, path));
  return result;
}

export default function sitemap(): MetadataRoute.Sitemap {
  const entries: MetadataRoute.Sitemap = [];
  const pages = ["/", "/resume", "/engineering", "/reflections", ...projectIds.map((id) => `/projects/${id}`)];

  for (const path of pages) {
    for (const lang of locales) {
      entries.push({
        url: absolute(href(lang, path)),
        changeFrequency: path === "/" ? "weekly" : "monthly",
        priority: path === "/" ? 1 : 0.8,
        alternates: { languages: languages(path) },
      });
    }
  }

  for (const collection of collections) {
    for (const lang of locales) {
      for (const post of getPosts(collection, lang).filter((p) => !p.noindex)) {
        const path = `/${collection}/${post.slug}`;
        entries.push({
          url: absolute(href(lang, path)),
          lastModified: post.updated ?? post.date,
          changeFrequency: "monthly",
          priority: 0.7,
          alternates: { languages: languages(path, post.languages) },
        });
      }
    }
  }

  entries.push({ url: absolute("/resume.pdf"), changeFrequency: "monthly", priority: 0.5 });
  return entries;
}
