/**
 * Projects shown in the "Projetos" section.
 *
 * How to edit:
 * - Order: the order of this array is the order on the page. The first
 *   `FEATURED_COUNT` projects are always visible; the rest appear under
 *   "Ver mais projetos".
 * - Add: copy an entry, give it a unique `id` (its page is
 *   `/<lang>/projects/<id>`), and put its media in `public/projects/<id>/`.
 * - Remove: delete the entry, or set `hidden: true` to keep it here but off
 *   the page.
 * - Languages: every text is written as `{ pt: "…", en: "…" }`, including the
 *   media descriptions (`alt`). `getProjects(lang)` returns one language.
 * - Media: `cover` is the card image or video (an array of portrait screens
 *   shows them side by side, good for mobile apps). `gallery` feeds the
 *   carousel on the project's page; images and videos can be mixed, in any
 *   number (Orbit and Orbitarium show how).
 * - Links: leave `site` or `github` out when they don't exist or the
 *   repository is private; the card only shows what's there.
 */

import type { Locale, Localized } from "@/i18n/config";

type Media<Text> =
  | { type: "image"; src: string; alt: Text; width: number; height: number }
  | { type: "video"; src: string; poster?: string; alt: Text; width: number; height: number };

type ProjectData<Text, List> = {
  id: string;
  title: Text;
  year: string;
  status: Text;
  /** One or two sentences for the card. */
  summary: Text;
  problem: Text;
  solution: Text;
  role: Text;
  result: Text;
  highlights: List;
  stack: string[];
  links: { site?: string; github?: string };
  cover: Media<Text> | Media<Text>[];
  gallery: Media<Text>[];
  hidden?: boolean;
};

/** A project as written here, with every text in both languages. */
type ProjectEntry = ProjectData<Localized, Localized<string[]>>;

/** A project in one language, as the components receive it. */
export type Project = ProjectData<string, string[]>;
export type ProjectMedia = Media<string>;

export const FEATURED_COUNT = 6;

const shot = (src: string, alt: Localized, width: number, height: number): Media<Localized> => ({
  type: "image",
  src,
  alt,
  width,
  height,
});

const memoraScreen = (name: string, alt: Localized) => shot(`/projects/memora/${name}.png`, alt, 390, 844);

const placeholder = (folder: string, alt: Localized) => shot(`/projects/${folder}/cover.svg`, alt, 1200, 675);

const orbitPreview = shot(
  "/projects/orbit/preview.png",
  {
    pt: "Tela inicial do Orbit com relógio, busca, filtros por categoria e atalhos",
    en: "Orbit's home screen with clock, search, category filters and shortcuts",
  },
  1920,
  1080,
);

const orbitGallery = [
  shot(
    "/projects/orbit/home.jpg",
    { pt: "Orbit: relógio, busca unificada, categorias e atalhos", en: "Orbit: clock, unified search, categories and shortcuts" },
    1568,
    769,
  ),
  shot(
    "/projects/orbit/themes.jpg",
    { pt: "Orbit: configurações com 11 temas e 12 estilos de cards", en: "Orbit: settings with 11 themes and 12 card styles" },
    1568,
    769,
  ),
  shot(
    "/projects/orbit/onboarding.png",
    {
      pt: "Orbit: boas-vindas com as dicas de uso, atalhos e paleta de comandos",
      en: "Orbit: welcome screen with usage tips, shortcuts and the command palette",
    },
    1440,
    900,
  ),
  shot("/projects/orbit/mobile.png", { pt: "Orbit no celular", en: "Orbit on a phone" }, 390, 844),
];

const orbitariumHome = shot(
  "/projects/orbitarium/home.png",
  {
    pt: "Página inicial do Orbitarium com a lista de aulas interativas",
    en: "Orbitarium's home page with the list of interactive lessons",
  },
  1440,
  1000,
);

const orbitariumGallery = [
  shot(
    "/projects/orbitarium/home.png",
    { pt: "Orbitarium: página inicial com as trilhas de estudo", en: "Orbitarium: home page with the study paths" },
    1440,
    1000,
  ),
  shot(
    "/projects/orbitarium/lesson.jpg",
    {
      pt: "Orbitarium: abertura de uma aula, com objetivos e pré-requisitos",
      en: "Orbitarium: the opening of a lesson, with goals and prerequisites",
    },
    1512,
    787,
  ),
  shot(
    "/projects/orbitarium/diagram.jpg",
    {
      pt: "Orbitarium: diagrama animado dentro de uma seção da aula",
      en: "Orbitarium: an animated diagram inside a lesson section",
    },
    1512,
    787,
  ),
  shot(
    "/projects/orbitarium/category.jpg",
    {
      pt: "Orbitarium: categoria de Inteligência Artificial com a trilha recomendada",
      en: "Orbitarium: the Artificial Intelligence category with its recommended path",
    },
    1568,
    769,
  ),
];

const meridianPreview = shot(
  "/projects/meridian/visualizador.jpg",
  {
    pt: "Demonstração do Meridian exibindo uma foto na janela inteira, com ferramentas e miniaturas sobrepostas",
    en: "Meridian demo showing a photo that fills the window, with floating tools and thumbnails",
  },
  1160,
  726,
);

const meridianSite = shot(
  "/projects/meridian/site.jpg",
  {
    pt: "Página do Meridian com a demonstração do app e um fundo azul que acompanha a foto",
    en: "Meridian website with the app demo and a blue backdrop that follows the photo",
  },
  1280,
  888,
);

const pulsarCover = shot(
  "/projects/pulsar/capa-pulsar.webp",
  {
    pt: "Temperatura da CPU na barra de menus do macOS, com o resumo do Pulsar aberto",
    en: "CPU temperature in the macOS menu bar, with the Pulsar popover open",
  },
  1920,
  1200,
);

const pulsarGallery = [
  pulsarCover,
  shot(
    "/projects/pulsar/popover-lima.webp",
    {
      pt: "Resumo do Pulsar no tema Lima com temperatura, CPU, RAM, SSD e bateria",
      en: "Pulsar popover in the Lima theme showing temperature, CPU, RAM, SSD and battery",
    },
    712,
    698,
  ),
  shot(
    "/projects/pulsar/tema-nevoa.webp",
    {
      pt: "Resumo do Pulsar no tema Névoa escuro, com fundo grafite e indicadores monocromáticos",
      en: "Pulsar popover in the dark Névoa theme, with a graphite background and monochrome indicators",
    },
    712,
    698,
  ),
];

const portfolioHome = shot(
  "/projects/portfolio-blog/home.png",
  {
    pt: "Página inicial do portfólio anterior com apresentação e projetos",
    en: "Home page of the previous portfolio, with introduction and projects",
  },
  1440,
  1000,
);

const memoraScreens = [
  memoraScreen("onboarding", { pt: "Memora: tela de boas-vindas", en: "Memora: welcome screen" }),
  memoraScreen("study", {
    pt: "Memora: sessão de estudo com repetição espaçada (FSRS-6)",
    en: "Memora: study session with FSRS-6 spaced repetition",
  }),
  memoraScreen("generate", {
    pt: "Memora: geração de cards a partir de texto ou PDF",
    en: "Memora: generating cards from text or a PDF",
  }),
  memoraScreen("chat", { pt: "Memora: chat com o tutor de IA do deck", en: "Memora: chat with the deck's AI tutor" }),
  memoraScreen("decks", { pt: "Memora: biblioteca de decks", en: "Memora: deck library" }),
];

const lumenCover = placeholder("em-construcao", {
  pt: "Ilustração do Lumen, ainda sem capturas públicas",
  en: "Illustration of Lumen, which has no public screenshots yet",
});
const constructionCover = placeholder("construcao-civil", {
  pt: "Ilustração do aplicativo para construção civil",
  en: "Illustration of the construction app",
});
const revelaCover = placeholder("revela-facil", {
  pt: "Ilustração do aplicativo Revela Fácil",
  en: "Illustration of the Revela Fácil app",
});
const cettCover = placeholder("cett-ufg", {
  pt: "Ilustração dos sistemas internos do CETT/UFG",
  en: "Illustration of CETT/UFG's internal systems",
});

const published: Localized = { pt: "Publicado", en: "Published" };
const clientProject: Localized = { pt: "Projeto de cliente", en: "Client project" };

const projects: ProjectEntry[] = [
  {
    id: "orbit",
    title: { pt: "Orbit", en: "Orbit" },
    year: "2026",
    status: published,
    summary: {
      pt: "Uma página inicial para o navegador, open source e local-first, pensada para organizar o dia sem depender de contas ou nuvem.",
      en: "An open-source, local-first browser start page built to organise your day without accounts or cloud sync.",
    },
    problem: {
      pt: "Quase toda página inicial de navegador ou é simples demais ou tenta prender você em uma conta na nuvem — e nenhuma separa bem os momentos de trabalho, estudo e descanso.",
      en: "Most browser start pages are either too bare-bones or try to lock you into a cloud account — and rarely help separate work, study and downtime.",
    },
    solution: {
      pt: "Criei uma PWA que guarda tudo no próprio navegador: você alterna entre espaços de trabalho e tem busca rápida, clima, notas, timer Pomodoro e vários temas à mão.",
      en: "I built a PWA that keeps everything right in the browser: you can switch between workspaces and have quick search, weather, notes, a Pomodoro timer and custom themes in one place.",
    },
    role: {
      pt: "Idealizei o produto, desenhei a interface e desenvolvi toda a aplicação.",
      en: "Designed the product and UI from scratch and built the entire client-side app.",
    },
    result: {
      pt: "Está no ar com código aberto e já recebeu contribuições de outros desenvolvedores no GitHub.",
      en: "Live and open source, and has already received contributions from other developers on GitHub.",
    },
    highlights: {
      pt: [
        "Funciona offline e não coleta nenhum dado pessoal",
        "Vários temas e estilos de layout para deixar com a sua cara",
        "Organização por drag-and-drop e backup fácil das configurações em arquivo",
      ],
      en: [
        "Works offline and collects zero personal data",
        "Multiple themes and layout styles you can tweak",
        "Drag-and-drop organisation with simple file import/export for backups",
      ],
    },
    stack: ["React", "Vite", "Tailwind CSS", "Zustand", "dnd-kit", "PWA"],
    links: { site: "https://orbit-portal.netlify.app/", github: "https://github.com/theusz-dev/orbit" },
    cover: orbitPreview,
    gallery: orbitGallery,
  },
  {
    id: "memora",
    title: { pt: "Memora", en: "Memora" },
    year: "2026",
    status: { pt: "Em evolução", en: "Active development" },
    summary: {
      pt: "App de flashcards offline-first com repetição espaçada (FSRS-6), leitura local de PDFs e um tutor de IA por deck — para Android, iOS e web.",
      en: "An offline-first flashcard app with FSRS-6 spaced repetition, on-device PDF reading and a per-deck AI tutor — for Android, iOS and the web.",
    },
    problem: {
      pt: "Transformar apostilas e PDFs em bons flashcards toma tempo demais — e quase todo app com IA cobra assinatura, exige cadastro e manda seus materiais para servidores externos.",
      en: "Turning study notes and PDFs into good flashcards takes hours — and most AI study apps lock you into a subscription, require an account and store your material on their servers.",
    },
    solution: {
      pt: "Criei um app em Flutter (Android, iOS e web) onde tudo fica salvo no aparelho e as revisões seguem o algoritmo FSRS-6, com áudio no idioma do deck. Ele lê PDFs localmente para sugerir cards, traz um tutor de IA configurável com explicações salvas no card e permite montar decks na web e enviar ao celular pelo seu próprio Google Drive.",
      en: "I built a Flutter app (Android, iOS and web) where everything stays on your device and reviews follow FSRS-6, with audio in each deck's language. It reads PDFs locally to suggest cards, pairs each deck with a configurable AI tutor and saved explanations, and lets you build decks on the web and send them to your phone through your own Google Drive.",
    },
    role: {
      pt: "Idealizei o produto, defini o visual e desenvolvi o aplicativo em Flutter, além da landing page.",
      en: "Created the product, designed the UI and built the Flutter app along with its landing page.",
    },
    result: {
      pt: "Na v0.9 e em evolução rumo às lojas, com código aberto (MIT), APK no GitHub Releases, site próprio e testes cobrindo banco, FSRS-6, PDF e sincronização.",
      en: "At v0.9 and heading to the app stores, with open-source (MIT) code, an APK on GitHub Releases, its own landing page and tests covering storage, FSRS-6, PDFs and sync.",
    },
    highlights: {
      pt: [
        "Estudo 100% offline com FSRS-6, modo estudo livre e áudio (TTS) no idioma do deck",
        "Leitura local de PDFs (em Dart puro) para gerar cards em lotes com revisão antes de salvar",
        "Tutor de IA com 6 perfis por deck e explicações salvas no card, usando sua própria chave da DeepSeek",
        "Envio opcional de decks da web para o celular pelo Google Drive, além de backup e importação em JSON",
      ],
      en: [
        "100% offline study with FSRS-6, free study mode and TTS audio in each deck's language",
        "On-device PDF reading (pure Dart) to generate cards in batches you review before saving",
        "AI tutor with 6 profiles per deck and saved card insights, using your own DeepSeek key",
        "Optional web-to-mobile deck transfer via Google Drive, plus JSON backup and batch import",
      ],
    },
    stack: ["Flutter", "Drift", "FSRS-6", "DeepSeek", "Riverpod", "Google Drive API", "Dart", "TTS"],
    links: { site: "https://theusz-dev.github.io/Memora/", github: "https://github.com/theusz-dev/Memora" },
    cover: [memoraScreens[1], memoraScreens[0], memoraScreens[3]],
    gallery: memoraScreens,
  },
  {
    id: "meridian",
    title: { pt: "Meridian", en: "Meridian" },
    year: "2026",
    status: { pt: "Código aberto", en: "Open source" },
    summary: {
      pt: "Visualizador nativo para macOS que coloca a foto em primeiro plano. Navegue por pastas, compare imagens lado a lado e recorte sem alterar o original.",
      en: "A native macOS image viewer that puts your photos first. Browse folders, compare images side by side and crop while preserving the original file.",
    },
    problem: {
      pt: "Abrir uma foto por vez quebra o ritmo quando você está revisando uma pasta inteira ou comparando imagens parecidas.",
      en: "Opening photos one at a time interrupts the flow when reviewing a folder or comparing similar images.",
    },
    solution: {
      pt: "Criei um app com navegação por teclado, miniaturas e janelas independentes. Os controles flutuam sobre a foto, e o visualizador carrega mais detalhes conforme o zoom.",
      en: "I built an app with keyboard navigation, thumbnails and independent windows. Controls float over the photo, and the viewer loads more detail as you zoom in.",
    },
    role: {
      pt: "Concepção do produto, design da interface, desenvolvimento em Swift e criação do site de apresentação.",
      en: "Product concept, interface design, Swift development and the project website.",
    },
    result: {
      pt: "Aplicativo de código aberto para Apple Silicon e Intel, com uma demonstração interativa no site.",
      en: "An open-source app for Apple Silicon and Intel Macs, with an interactive demo on its website.",
    },
    highlights: {
      pt: [
        "Navegação por pastas com miniaturas, filtro e atalhos de teclado",
        "Janelas independentes para comparar fotos lado a lado",
        "Recorte e rotação com exportação de uma cópia em PNG ou JPEG",
      ],
      en: [
        "Folder browsing with thumbnails, filtering and keyboard shortcuts",
        "Independent windows for side-by-side photo comparisons",
        "Crop and rotate, then export a PNG or JPEG copy",
      ],
    },
    stack: ["Swift", "AppKit", "SwiftUI", "Image I/O", "Sparkle"],
    links: { site: "https://theusz-dev.github.io/meridian/", github: "https://github.com/theusz-dev/meridian" },
    cover: meridianPreview,
    gallery: [meridianPreview, meridianSite],
  },
  {
    id: "pulsar",
    title: { pt: "Pulsar", en: "Pulsar" },
    year: "2026",
    status: published,
    summary: {
      pt: "Monitor nativo para Macs com Apple Silicon. Mostra a temperatura da CPU na barra de menus e reúne as outras métricas do sistema a um clique.",
      en: "A native monitor for Apple Silicon Macs. See CPU temperature in the menu bar and open the rest of your system metrics with a click.",
    },
    problem: {
      pt: "Meu MacBook Air M5 não tem ventoinha. Eu queria saber quando ele estava esquentando enquanto trabalhava, sem precisar deixar um painel aberto.",
      en: "My M5 MacBook Air has no fan. I wanted to see when it was heating up during work without keeping a dashboard open.",
    },
    solution: {
      pt: "Criei um app em Swift que exibe a maior leitura entre os sensores de CPU disponíveis. Um clique abre o resumo com o estado térmico do macOS, uso da CPU, memória, SSD e bateria.",
      en: "I built a Swift app that shows the highest reading from the available CPU sensors. One click reveals macOS thermal state, CPU and memory usage, SSD space and battery status.",
    },
    role: {
      pt: "Concepção do produto, design da interface e desenvolvimento nativo para macOS.",
      en: "Product concept, interface design and native macOS development.",
    },
    result: {
      pt: "Disponível pelo GitHub Releases para Macs com Apple Silicon e macOS 14 ou posterior.",
      en: "Available through GitHub Releases for Apple Silicon Macs running macOS 14 or later.",
    },
    highlights: {
      pt: [
        "Identificação do sensor que forneceu a leitura de temperatura",
        "Uso da CPU por núcleo, pressão de memória, espaço livre no SSD e atividade de rede",
        "Até 15 minutos de histórico de temperatura e uso da CPU, com seis temas de interface",
      ],
      en: [
        "Identifies which sensor provided the temperature reading",
        "Per-core CPU usage, memory pressure, free SSD space and network activity",
        "Up to 15 minutes of temperature and CPU usage history, with six interface themes",
      ],
    },
    stack: ["Swift", "SwiftUI", "AppKit", "IOKit"],
    links: { site: "https://theusz-dev.github.io/Pulsar/", github: "https://github.com/theusz-dev/Pulsar" },
    cover: pulsarCover,
    gallery: pulsarGallery,
  },
  {
    id: "portfolio",
    title: { pt: "Portfólio + blogs", en: "Portfolio + blogs" },
    year: "2026",
    status: published,
    summary: {
      pt: "Este próprio site: meu canto na web para reunir projetos, trajetória e dois blogs (um técnico e outro mais pessoal), em português e inglês.",
      en: "This very site: my corner of the web bringing together my projects, background and two blogs (one technical, one personal) in Portuguese and English.",
    },
    problem: {
      pt: "Manter portfólio, currículo e textos espalhados em lugares diferentes dava trabalho para atualizar e nunca contava a história completa.",
      en: "Keeping my portfolio, CV and writing scattered across different platforms made updates a chore and never told the full story in one place.",
    },
    solution: {
      pt: "Juntei tudo em uma única aplicação Next.js bilíngue, com visual próprio inspirado em cartas celestes e textos escritos diretamente em MDX.",
      en: "I brought everything under one bilingual Next.js app, with a custom visual identity inspired by star charts and posts written in MDX.",
    },
    role: {
      pt: "Desenhei cada detalhe visual, criei as ilustrações em código e desenvolvi o site e os blogs.",
      en: "Designed the visual identity, coded the procedural illustrations and built both the portfolio and the blogs.",
    },
    result: {
      pt: "Uma casa única na internet onde consigo publicar textos novos ou atualizar projetos em poucos minutos.",
      en: "A single home on the web where I can publish new writing or update projects in minutes.",
    },
    highlights: {
      pt: ["Totalmente em português e inglês", "Portfólio e dois blogs morando no mesmo código", "Cuidado com SEO, performance e acessibilidade"],
      en: ["Fully bilingual in Portuguese and English", "Portfolio and two distinct blogs in one codebase", "Built with care for SEO, performance and accessibility"],
    },
    stack: ["Next.js", "TypeScript", "next-intl", "Tailwind CSS", "Velite", "MDX"],
    links: {
      site: "https://theusz.dev/",
      github: "https://github.com/theusz-dev/portfolio-dev",
    },
    cover: portfolioHome,
    gallery: [portfolioHome],
  },
  {
    id: "lumen",
    title: { pt: "Lumen", en: "Lumen" },
    year: "2026",
    status: { pt: "MVP privado", en: "Private MVP" },
    summary: {
      pt: "Sistema web para pequenos times organizarem projetos, tarefas, caixa financeiro e divisão de lucros no mesmo lugar.",
      en: "A web app for small teams to manage projects, tasks, cash flow and profit sharing under one roof.",
    },
    problem: {
      pt: "Times pequenos costumam usar um app para tarefas, planilhas soltas para o financeiro e outra conta para dividir o lucro de cada projeto — e nada conversa entre si.",
      en: "Small teams often juggle one tool for tasks, spreadsheets for expenses and separate math to split project profits — with zero connection between them.",
    },
    solution: {
      pt: "Construí um espaço compartilhado onde cada projeto já nasce com seu quadro Kanban, entradas e saídas, metas e o cálculo automático de quanto cabe a cada pessoa no fim do mês.",
      en: "I built a shared workspace where every project comes with its own Kanban board, income and expense tracking, goals and automated monthly profit-splitting.",
    },
    role: {
      pt: "Defini o produto, modelei as regras financeiras e desenvolvi o sistema completo (front e back-end).",
      en: "Defined the product, modelled the financial rules and built the full-stack application.",
    },
    result: {
      pt: "MVP rodando com login, múltiplos projetos, controle de permissões e fechamento financeiro testado.",
      en: "Working MVP complete with authentication, multi-project permissions and tested financial calculations.",
    },
    highlights: {
      pt: [
        "Código organizado por domínio usando Server Actions do Next.js",
        "Controle fino de quem pode ver ou editar cada projeto",
        "Cálculos financeiros isolados e cobertos por testes automatizados",
      ],
      en: [
        "Domain-driven structure built on Next.js Server Actions",
        "Fine-grained permissions per project",
        "Isolated financial logic backed by automated tests",
      ],
    },
    stack: ["Next.js", "TypeScript", "PostgreSQL", "Drizzle ORM", "Auth.js", "Zod"],
    links: {},
    cover: lumenCover,
    gallery: [lumenCover],
  },
  {
    id: "construcao-civil",
    title: { pt: "App para construção civil", en: "Construction app" },
    year: "2024 — 2025",
    status: clientProject,
    summary: {
      pt: "Aplicativo Flutter construído do zero para colocar a operação de uma startup de construção civil no bolso dos usuários.",
      en: "A full Flutter app built from scratch to put a construction startup's daily operations on mobile.",
    },
    problem: {
      pt: "O cliente já tinha um back-end grande pronto, mas precisava tirar o aplicativo do papel e conectar dezenas de fluxos diferentes sem atrasar o lançamento.",
      en: "The client already had a large backend ready to go, but needed someone to bring the mobile app to life across dozens of workflows on a tight schedule.",
    },
    solution: {
      pt: "Desenvolvi o app inteiro em Flutter, estruturando mais de 30 telas e amarrando mais de 60 endpoints da API em entregas semanais.",
      en: "I built the entire Flutter app, putting together over 30 screens and wiring them up to more than 60 API routes through steady weekly deliveries.",
    },
    role: {
      pt: "Fui responsável por todo o desenvolvimento mobile, integração com a API e alinhamento das entregas à distância.",
      en: "Handled all mobile development, API integrations and remote delivery milestones.",
    },
    result: {
      pt: "App entregue e aprovado pelo cliente — e foi esse projeto que me levou a ser contratado em definitivo pela Umobi.",
      en: "App shipped to the client — and the success of this project led directly to my full-time offer at Umobi.",
    },
    highlights: {
      pt: ["Mais de 30 telas criadas em Flutter", "Mais de 60 rotas de API integradas", "Ritmo constante de entregas trabalhando 100% remoto"],
      en: ["30+ Flutter screens built from the ground up", "60+ API endpoints integrated", "Steady, reliable delivery working 100% remotely"],
    },
    stack: ["Flutter", "Dart", "REST APIs"],
    links: {},
    cover: constructionCover,
    gallery: [constructionCover],
  },
  {
    id: "revela-facil",
    title: { pt: "Revela Fácil — Fujioka", en: "Revela Fácil — Fujioka" },
    year: "2024 — 2025",
    status: clientProject,
    summary: {
      pt: "Desenvolvimento de novas jornadas em Flutter para o aplicativo de revelação de fotos da Fujioka.",
      en: "New Flutter user flows for Fujioka's photo-printing app in production.",
    },
    problem: {
      pt: "Por ser um aplicativo já usado por clientes da rede, qualquer tela nova precisava seguir o design à risca e conversar com os serviços existentes sem quebrar nada.",
      en: "Because the app was already in customers' hands, new screens had to match the approved designs down to the pixel and plug into existing services without regressions.",
    },
    solution: {
      pt: "Transformei os protótipos do Figma em telas Flutter responsivas e conectei toda a parte de login e listagem de produtos com a API da plataforma.",
      en: "I translated the Figma prototypes into responsive Flutter screens and hooked up the login and product catalogue flows to their backend APIs.",
    },
    role: {
      pt: "Implementação das telas em Flutter e integração com as APIs REST.",
      en: "Flutter UI implementation and REST API integration.",
    },
    result: {
      pt: "Fluxos entregues dentro do cronograma e incorporados ao aplicativo oficial.",
      en: "New flows delivered on schedule and rolled into the live app.",
    },
    highlights: {
      pt: ["Evolução de um app real já em produção", "Fluxos de login e sessão integrados", "Catálogo de produtos alimentado via API"],
      en: ["Shipped into an active production app", "Authentication and session flows wired up", "Product catalogue driven by live APIs"],
    },
    stack: ["Flutter", "Dart", "REST APIs", "Figma"],
    links: {},
    cover: revelaCover,
    gallery: [revelaCover],
  },
  {
    id: "cett-ufg",
    title: { pt: "Sistemas internos — CETT/UFG", en: "Internal systems — CETT/UFG" },
    year: "2024 — 2025",
    status: { pt: "Experiência profissional", en: "Professional experience" },
    summary: {
      pt: "Melhoria de sistemas web em Django e criação de aplicativos internos para facilitar a rotina das equipes da Fundação RTVE — CETT/UFG.",
      en: "Improving Django web systems and building internal apps to make daily operations smoother at Fundação RTVE — CETT/UFG.",
    },
    problem: {
      pt: "Vários setores sofriam com telas que demoravam quase um minuto para carregar e ainda faziam controles importantes no papel ou em planilhas.",
      en: "Several departments were dealing with pages that took nearly a minute to load, while still tracking day-to-day operations on paper or spreadsheets.",
    },
    solution: {
      pt: "Reescrevi consultas pesadas no Django/PostgreSQL para destravar os sistemas web, criei novas APIs e desenvolvi um app em Flutter para registrar a saída de veículos com foto e assinatura na tela.",
      en: "I rewrote heavy Django/PostgreSQL queries to speed up the web systems, built new REST APIs and created a Flutter app for logging fleet vehicles with photos and on-screen signatures.",
    },
    role: {
      pt: "Conversava direto com o pessoal de cada setor para entender a dor, desenvolvia a solução na web ou no mobile e documentava tudo.",
      en: "Sat down with the teams to understand their bottlenecks, built the web or mobile fix, and documented how everything worked.",
    },
    result: {
      pt: "Páginas que levavam até 60 segundos passaram a abrir rápido e o controle de veículos deixou de depender de papel.",
      en: "Pages that used to take up to 60 seconds now load quickly, and fleet tracking moved off paper.",
    },
    highlights: {
      pt: ["Otimização de queries que derrubou esperas de 20–60s", "Evolução contínua de sistemas em Django", "App Flutter para uso da frota com fotos e assinatura digital"],
      en: ["Query tuning that cut 20–60s load times", "Ongoing feature work in Django", "Flutter fleet app with photos and digital signatures"],
    },
    stack: ["Python", "Django", "PostgreSQL", "Flutter", "REST APIs"],
    links: {},
    cover: cettCover,
    gallery: [cettCover],
  },
];

function localizeMedia(media: Media<Localized>, lang: Locale): ProjectMedia {
  return { ...media, alt: media.alt[lang] };
}

function localizeProject(project: ProjectEntry, lang: Locale): Project {
  const { cover, gallery } = project;
  return {
    ...project,
    title: project.title[lang],
    status: project.status[lang],
    summary: project.summary[lang],
    problem: project.problem[lang],
    solution: project.solution[lang],
    role: project.role[lang],
    result: project.result[lang],
    highlights: project.highlights[lang],
    cover: Array.isArray(cover) ? cover.map((m) => localizeMedia(m, lang)) : localizeMedia(cover, lang),
    gallery: gallery.map((m) => localizeMedia(m, lang)),
  };
}

/** Ids of the projects that have a page (the same in every language). */
export const projectIds = projects.filter((project) => !project.hidden).map((project) => project.id);

/** The visible projects, in page order, in one language. */
export function getProjects(lang: Locale): Project[] {
  return projects.filter((project) => !project.hidden).map((project) => localizeProject(project, lang));
}
