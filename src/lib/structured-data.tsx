import skills from "@/content/skills.json";
import { getProfile } from "@/content/portfolio";
import type { Project } from "@/content/projects";
import { href, htmlLang, locales, type Locale } from "@/i18n/config";
import { absoluteUrl, siteName, siteUrl } from "@/i18n/metadata";
import type { Post } from "@/lib/blog/posts";

/**
 * schema.org data (JSON-LD) that tells search engines who the site is about:
 * one Person, referenced by `@id` from every page, plus what each page is.
 * Test with https://search.google.com/test/rich-results.
 */

type Node = Record<string, unknown>;

const origin = siteUrl.origin;
const ids = {
  person: `${origin}/#person`,
  website: `${origin}/#website`,
};

/** `<script type="application/ld+json">`, with `<` escaped so text can't close the tag. */
export function JsonLd({ data }: { data: Node | Node[] }) {
  const json = JSON.stringify({ "@context": "https://schema.org", "@graph": Array.isArray(data) ? data : [data] });
  return <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: json.replace(/</g, "\\u003c") }} />;
}

/** The person behind the site: name variants, role, place, school, skills, profiles. */
export function personNode(lang: Locale): Node {
  const profile = getProfile(lang);
  return {
    "@type": "Person",
    "@id": ids.person,
    name: profile.name,
    alternateName: ["Matheus Fernandes", "theusz", siteName],
    givenName: profile.firstName,
    familyName: "Fernandes da Silva",
    jobTitle: profile.role,
    description: profile.summary,
    url: absoluteUrl(href(lang)),
    image: {
      "@type": "ImageObject",
      url: absoluteUrl(profile.photo.src),
      width: profile.photo.width,
      height: profile.photo.height,
      caption: profile.name,
    },
    email: `mailto:${profile.email}`,
    address: { "@type": "PostalAddress", addressLocality: "Goiânia", addressRegion: "GO", addressCountry: "BR" },
    alumniOf: { "@type": "CollegeOrUniversity", name: "Universidade Federal de Goiás", alternateName: "UFG", sameAs: "https://www.ufg.br" },
    knowsLanguage: ["pt-BR", "en"],
    knowsAbout: [...new Set([...profile.topStack, ...skills.flatMap((group) => group.items)])],
    sameAs: profile.social.map((link) => link.href),
  };
}

function websiteNode(): Node {
  return {
    "@type": "WebSite",
    "@id": ids.website,
    url: origin,
    name: siteName,
    alternateName: "Matheus Fernandes",
    inLanguage: locales.map((locale) => htmlLang[locale]),
    author: { "@id": ids.person },
    publisher: { "@id": ids.person },
  };
}

/** Home page: a profile page about the person, on the website. */
export function homeGraph(lang: Locale, title: string, description: string): Node[] {
  const url = absoluteUrl(href(lang));
  return [
    {
      "@type": "ProfilePage",
      "@id": `${url}#page`,
      url,
      name: title,
      description,
      inLanguage: htmlLang[lang],
      isPartOf: { "@id": ids.website },
      mainEntity: { "@id": ids.person },
      about: { "@id": ids.person },
    },
    personNode(lang),
    websiteNode(),
  ];
}

/** Breadcrumb trail; every step is `[name, path]`. */
function breadcrumbs(lang: Locale, steps: [string, string][]): Node {
  return {
    "@type": "BreadcrumbList",
    itemListElement: steps.map(([name, path], index) => ({
      "@type": "ListItem",
      position: index + 1,
      name,
      item: absoluteUrl(href(lang, path)),
    })),
  };
}

/** A project page: the work, credited to the person. */
export function projectGraph(lang: Locale, project: Project): Node[] {
  const path = `/projects/${project.id}`;
  const url = absoluteUrl(href(lang, path));
  const work: Node = {
    "@type": project.links.github ? "SoftwareSourceCode" : "CreativeWork",
    "@id": `${url}#work`,
    name: project.title,
    description: project.summary,
    abstract: project.solution,
    url,
    inLanguage: htmlLang[lang],
    dateCreated: project.year,
    keywords: project.stack.join(", "),
    author: { "@id": ids.person },
    creator: { "@id": ids.person },
    isPartOf: { "@id": ids.website },
  };
  if (project.links.github) {
    work.codeRepository = project.links.github;
    work.programmingLanguage = project.stack;
  }
  const sameAs = [project.links.site, project.links.github].filter(Boolean);
  if (sameAs.length) work.sameAs = sameAs;

  return [work, breadcrumbs(lang, [["Matheus Fernandes", "/"], [project.title, path]]), personNode(lang)];
}

/** A blog post, written by the person. */
export function postGraph(post: Post, blogName: string): Node[] {
  const path = `/${post.collection}/${post.slug}`;
  const url = absoluteUrl(href(post.lang, path));
  return [
    {
      "@type": "BlogPosting",
      "@id": `${url}#post`,
      headline: post.title,
      description: post.description,
      url,
      mainEntityOfPage: url,
      inLanguage: htmlLang[post.lang],
      datePublished: post.date,
      dateModified: post.updated ?? post.date,
      keywords: post.tags.join(", "),
      wordCount: post.readingMinutes * 200,
      author: { "@id": ids.person, "@type": "Person", name: "Matheus Fernandes", url: absoluteUrl(href(post.lang)) },
      publisher: { "@id": ids.person },
      isPartOf: { "@type": "Blog", name: blogName, url: absoluteUrl(href(post.lang, `/${post.collection}`)) },
    },
    breadcrumbs(post.lang, [["Matheus Fernandes", "/"], [blogName, `/${post.collection}`], [post.title, path]]),
    personNode(post.lang),
  ];
}

/** The resume page: a profile page about the same person. */
export function resumeGraph(lang: Locale, title: string, description: string, pageName: string): Node[] {
  const url = absoluteUrl(href(lang, "/resume"));
  return [
    {
      "@type": "ProfilePage",
      "@id": `${url}#page`,
      url,
      name: title,
      description,
      inLanguage: htmlLang[lang],
      isPartOf: { "@id": ids.website },
      mainEntity: { "@id": ids.person },
    },
    breadcrumbs(lang, [["Matheus Fernandes", "/"], [pageName, "/resume"]]),
    personNode(lang),
  ];
}
