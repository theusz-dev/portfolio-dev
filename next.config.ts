import createMDX from "@next/mdx";
import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  async redirects() {
    // URLs of the old site that search engines still have indexed. Specific
    // rules come first: Next.js uses the first one that matches.
    const lang = "/:lang(pt|en)";
    const oldTechPosts = "building-rag-pipeline|hidden-transmission|nextjs-performance-tips";
    const oldReflections = "loneliness-of-learning-ai|on-building-in-public";
    return [
      // The resume page became a PDF.
      { source: `${lang}/resume`, destination: "/resume.pdf", permanent: true },
      { source: "/resume", destination: "/resume.pdf", permanent: true },

      // Projects whose id changed or that left the portfolio.
      { source: `${lang}/projects/portfolio-blog`, destination: "/:lang/projects/portfolio", permanent: true },
      { source: `${lang}/projects/sistemas-cett-ufg`, destination: "/:lang/projects/cett-ufg", permanent: true },
      { source: `${lang}/projects/orbitarium`, destination: "/:lang", permanent: true },

      // Posts of the old blogs that no longer exist: send to the blog's index.
      { source: `${lang}/tech/:slug(${oldTechPosts})`, destination: "/:lang/engineering", permanent: true },
      { source: `${lang}/reflections/:slug(${oldReflections})`, destination: "/:lang/reflections", permanent: true },

      // The engineering blog was `/tech` on the old site; keep those links alive.
      { source: `${lang}/tech`, destination: "/:lang/engineering", permanent: true },
      { source: `${lang}/tech/:path*`, destination: "/:lang/engineering/:path*", permanent: true },
      { source: "/tech/:path*", destination: "/engineering/:path*", permanent: true },
    ];
  },
};

// Blog posts (src/content/{engineering,reflections}/{pt,en}/<slug>.mdx).
// Plugins are named by string so Turbopack can load them; options must stay serializable.
const withMDX = createMDX({
  options: {
    remarkPlugins: ["remark-frontmatter", "remark-gfm"],
    rehypePlugins: [
      "rehype-slug",
      [
        "rehype-pretty-code",
        {
          // Both themes are emitted as CSS variables (--shiki-light / --shiki-dark);
          // each blog's CSS picks one, so code follows the blog's light/dark theme.
          theme: { light: "github-light", dark: "github-dark" },
          defaultColor: false,
          keepBackground: false,
        },
      ],
    ],
  },
});

export default withMDX(nextConfig);
