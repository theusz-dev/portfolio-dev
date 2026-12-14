import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { format, hasLocale } from "@/i18n/config";
import { getDictionary } from "@/i18n/dictionaries";
import { authorName, pageMetadata } from "@/i18n/metadata";
import { JsonLd, homeGraph } from "@/lib/structured-data";
import { HorizonteHero } from "../prototipos/horizonte/_components/HorizonteHero";
import { Firmament } from "../prototipos/horizonte/observatorio/leituras/ambient/Firmament";
import { fontVariables } from "../prototipos/horizonte/_components/fonts";
import theme from "../prototipos/horizonte/_components/theme.module.css";
import { Ai } from "../prototipos/horizonte/observatorio/leituras/Ai";
import { Experience } from "../prototipos/horizonte/observatorio/leituras/Experience";
import { Footer } from "../prototipos/horizonte/observatorio/leituras/Footer";
import { Projects } from "../prototipos/horizonte/observatorio/leituras/projects/Projects";
import { Reading } from "../prototipos/horizonte/observatorio/leituras/Reading";
import { Skills } from "../prototipos/horizonte/observatorio/leituras/Skills";
import { Writing } from "../prototipos/horizonte/observatorio/leituras/writing/Writing";
import meridiano from "../prototipos/horizonte/observatorio/leituras/meridiano.module.css";
import { newsreader } from "../prototipos/horizonte/observatorio/leituras/textFont";

type Props = { params: Promise<{ lang: string }> };

async function langFrom({ params }: Props) {
  const { lang } = await params;
  if (!hasLocale(lang)) notFound();
  return lang;
}

export async function generateMetadata(props: Props): Promise<Metadata> {
  const lang = await langFrom(props);
  const t = getDictionary(lang);
  return pageMetadata({
    lang,
    type: "profile",
    title: format(t.meta.title, { name: authorName }),
    socialTitle: format(t.meta.socialTitle, { name: authorName }),
    description: t.meta.description,
  });
}

/** The chosen design (Horizonte · Observatório · Carta celeste · Meridiano). */
export default async function Home(props: Props) {
  const lang = await langFrom(props);
  const t = getDictionary(lang);
  return (
    <>
      <JsonLd data={homeGraph(lang, format(t.meta.title, { name: authorName }), t.meta.description)} />
      <main data-portfolio="" className={`${theme.theme} ${theme.adaptive} ${fontVariables} ${newsreader.variable} ${meridiano.meridiano}`}>
        <HorizonteHero
          lang={lang}
          languageSwitch
          themeSwitch
          projectId="projetos"
          sectionLinks={{ experience: "#experiencia", skills: "#habilidades", ai: "#ia", contact: "#contato" }}
        />
        <Reading variant="meridiano" lang={lang} />
        <Experience lang={lang} />
        <Skills lang={lang} />
        <Projects lang={lang} />
        <Ai lang={lang} />
        <Writing lang={lang} />
        <Footer lang={lang} />
      </main>
      <Firmament />
    </>
  );
}
