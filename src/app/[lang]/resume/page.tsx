import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { notFound } from "next/navigation";
import experience from "@/content/experience.json";
import { getProfile } from "@/content/portfolio";
import { getProjects } from "@/content/projects";
import skills from "@/content/skills.json";
import { format, hasLocale, href, htmlLang, locales, type Locale } from "@/i18n/config";
import { getDictionary } from "@/i18n/dictionaries";
import { LanguageSwitch } from "@/i18n/LanguageSwitch";
import { authorName, pageMetadata } from "@/i18n/metadata";
import { JsonLd, resumeGraph } from "@/lib/structured-data";
import { Firmament } from "../../prototipos/horizonte/observatorio/leituras/ambient/Firmament";
import { fontVariables } from "../../prototipos/horizonte/_components/fonts";
import theme from "../../prototipos/horizonte/_components/theme.module.css";
import { ThemeButton } from "../../prototipos/horizonte/_components/ThemeButton";
import meridiano from "../../prototipos/horizonte/observatorio/leituras/meridiano.module.css";
import p from "../../prototipos/horizonte/observatorio/leituras/projects/project-page.module.css";
import s from "../../prototipos/horizonte/observatorio/leituras/projects/projects.module.css";
import { newsreader } from "../../prototipos/horizonte/observatorio/leituras/textFont";
import r from "./resume.module.css";

/**
 * The resume as a web page: the same facts as /resume.pdf, in text search
 * engines can read (and the URL the old site's resume had).
 */

export const dynamicParams = false;

export function generateStaticParams() {
  return locales.map((lang) => ({ lang }));
}

const text = {
  pt: {
    page: "Currículo",
    title: "Currículo de {name} — Desenvolvedor Full Stack",
    description:
      "Currículo de Matheus Fernandes da Silva, desenvolvedor full stack (Flutter, React, Next.js, TypeScript, Python, Laravel): experiência, formação na UFG, projetos e habilidades.",
    back: "Início",
    navLabel: "Navegação do currículo",
    download: "Baixar PDF",
    experience: "Experiência",
    education: "Formação",
    projects: "Projetos em destaque",
    skills: "Habilidades",
    facts: "Resumo",
    location: "Local",
    availability: "Busca",
    availabilityValue: "Vaga 100% remota",
    years: "Experiência",
    degree: "Bacharelado em Engenharia de Computação",
    school: "Universidade Federal de Goiás (UFG)",
    schoolPeriod: "2020 – dez. 2026 (previsão)",
    closing: "Quer conversar sobre uma vaga? _Respondo rápido._",
    contactLabel: "Contato",
    photoAlt: "Foto de {name}, desenvolvedor full stack",
  },
  en: {
    page: "Resume",
    title: "{name} — Full-Stack Developer Resume",
    description:
      "Resume of Matheus Fernandes da Silva, full-stack developer (Flutter, React, Next.js, TypeScript, Python, Laravel): experience, Computer Engineering at UFG, projects and skills.",
    back: "Home",
    navLabel: "Resume navigation",
    download: "Download PDF",
    experience: "Experience",
    education: "Education",
    projects: "Selected projects",
    skills: "Skills",
    facts: "At a glance",
    location: "Based in",
    availability: "Looking for",
    availabilityValue: "Fully remote role",
    years: "Experience",
    degree: "B.Sc. in Computer Engineering",
    school: "Federal University of Goiás (UFG), Brazil",
    schoolPeriod: "2020 – Dec 2026 (expected)",
    closing: "Hiring for a remote role? _I reply quickly._",
    contactLabel: "Contact",
    photoAlt: "Photo of {name}, full-stack developer",
  },
} satisfies Record<Locale, Record<string, string>>;

type Props = { params: Promise<{ lang: string }> };

async function langFrom({ params }: Props) {
  const { lang } = await params;
  if (!hasLocale(lang)) notFound();
  return lang;
}

export async function generateMetadata(props: Props): Promise<Metadata> {
  const lang = await langFrom(props);
  const t = text[lang];
  return pageMetadata({
    lang,
    path: "/resume",
    type: "profile",
    title: format(t.title, { name: authorName }),
    description: t.description,
  });
}

/** "jan. de 2026" / "Jan 2026" from "2026-01". */
function month(value: string, lang: Locale) {
  const [year, m] = value.split("-").map(Number);
  return new Date(Date.UTC(year, m - 1, 1)).toLocaleDateString(htmlLang[lang], { month: "short", year: "numeric", timeZone: "UTC" });
}

/** `_text_` → <em>text</em> (one pair at most). */
function emphasis(line: string) {
  const [before, inner, after] = line.split("_");
  return inner === undefined ? line : (
    <>
      {before}
      <em>{inner}</em>
      {after}
    </>
  );
}

export default async function ResumePage(props: Props) {
  const lang = await langFrom(props);
  const t = text[lang];
  const dict = getDictionary(lang);
  const profile = getProfile(lang);
  const projects = getProjects(lang).slice(0, 6);
  const linkedin = profile.social.find((link) => link.label === "LinkedIn");
  const github = profile.social.find((link) => link.label === "GitHub");

  return (
    <>
      <JsonLd data={resumeGraph(lang, format(t.title, { name: authorName }), t.description, t.page)} />
      <main data-portfolio="" className={`${theme.theme} ${theme.adaptive} ${fontVariables} ${newsreader.variable} ${meridiano.meridiano}`}>
        <div className={p.shell}>
          <nav className={p.topbar} aria-label={t.navLabel}>
            <Link href={href(lang)} className={p.back}>
              <span aria-hidden="true">←</span> {t.back}
            </Link>
            <div className={p.topbarEnd}>
              <LanguageSwitch className={p.language} lang={lang} label={dict.language.label} names={dict.language.names} />
              <ThemeButton labels={dict.theme} />
              <Link href={href(lang)} className={p.brand}>
                {profile.shortName}
              </Link>
            </div>
          </nav>

          <header className={p.header}>
            <div className={r.intro}>
              <Image
                className={r.photo}
                src={profile.photo.src}
                width={profile.photo.width}
                height={profile.photo.height}
                alt={format(t.photoAlt, { name: profile.name })}
                priority
              />
              <div>
                <p className={s.meta}>
                  <span>{t.page}</span> {profile.location}
                </p>
                <h1 className={p.title}>{profile.name}</h1>
              </div>
            </div>
            <p className={p.lead}>
              {profile.role} · {profile.roleScope}. {profile.summary}
            </p>
            <div className={s.pills}>
              <a className={s.pill} href={profile.resume} download>
                {t.download} <span aria-hidden="true">↓</span>
              </a>
              <a className={s.pillGhost} href={`mailto:${profile.email}`}>
                {profile.email}
              </a>
              {linkedin && (
                <a className={s.pillGhost} href={linkedin.href} rel="me">
                  LinkedIn <span aria-hidden="true">↗</span>
                </a>
              )}
              {github && (
                <a className={s.pillGhost} href={github.href} rel="me">
                  GitHub <span aria-hidden="true">↗</span>
                </a>
              )}
            </div>
          </header>

          <div className={p.body}>
            <div>
              <section className={r.section} aria-labelledby="resume-experience">
                <h2 id="resume-experience" className={r.heading}>
                  <span>01</span> {t.experience}
                </h2>
                <ol className={r.list}>
                  {experience.map((job) => (
                    <li key={job.id} className={r.item}>
                      <div className={r.itemHead}>
                        <h3>
                          {job.role[lang]} <span>· {job.company}</span>
                        </h3>
                        <p className={r.when}>
                          {month(job.period.start, lang)} – {month(job.period.end, lang)}
                        </p>
                      </div>
                      <ul className={r.points}>
                        {job.highlights[lang].map((point) => (
                          <li key={point}>{point}</li>
                        ))}
                      </ul>
                      <ul className={s.chips}>
                        {job.stack.map((tech) => (
                          <li key={tech}>{tech}</li>
                        ))}
                      </ul>
                    </li>
                  ))}
                </ol>
              </section>

              <section className={r.section} aria-labelledby="resume-education">
                <h2 id="resume-education" className={r.heading}>
                  <span>02</span> {t.education}
                </h2>
                <div className={r.item}>
                  <div className={r.itemHead}>
                    <h3>
                      {t.degree} <span>· {t.school}</span>
                    </h3>
                    <p className={r.when}>{t.schoolPeriod}</p>
                  </div>
                </div>
              </section>

              <section className={r.section} aria-labelledby="resume-projects">
                <h2 id="resume-projects" className={r.heading}>
                  <span>03</span> {t.projects}
                </h2>
                <ul className={r.list}>
                  {projects.map((project) => (
                    <li key={project.id} className={r.item}>
                      <div className={r.itemHead}>
                        <h3>
                          <Link href={href(lang, `/projects/${project.id}`)} className={r.projectLink}>
                            {project.title}
                          </Link>{" "}
                          <span>· {project.stack.slice(0, 4).join(", ")}</span>
                        </h3>
                        <p className={r.when}>{project.year}</p>
                      </div>
                      <p className={r.summary}>{project.summary}</p>
                    </li>
                  ))}
                </ul>
              </section>
            </div>

            <aside className={p.aside} aria-label={t.facts}>
              <dl className={p.card}>
                <div>
                  <dt>{t.location}</dt>
                  <dd>{profile.city}</dd>
                </div>
                <div>
                  <dt>{t.years}</dt>
                  <dd>{profile.yearsExperience}</dd>
                </div>
                <div>
                  <dt>{t.availability}</dt>
                  <dd>{t.availabilityValue}</dd>
                </div>
              </dl>

              <h2 className={s.sideLabel}>{t.skills}</h2>
              {skills.map((group) => (
                <div key={group.id} className={r.skillGroup}>
                  <h3 className={r.skillTitle}>{group.category[lang]}</h3>
                  <ul className={s.chips}>
                    {group.items.map((item) => (
                      <li key={item}>{item}</li>
                    ))}
                  </ul>
                </div>
              ))}
            </aside>
          </div>

          <footer className={p.closing}>
            <p>{emphasis(t.closing)}</p>
            <div className={p.closingActions}>
              <a className={s.pill} href={`mailto:${profile.email}`}>
                {profile.ctaContact} <span aria-hidden="true">↗</span>
              </a>
              <a className={s.pillGhost} href={profile.resume} download>
                {t.download}
              </a>
            </div>
          </footer>
        </div>
      </main>
      <Firmament />
    </>
  );
}
