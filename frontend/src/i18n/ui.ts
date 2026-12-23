// Textos por idioma. Conteúdo separado do código (PT é o idioma padrão).
export const langs = ['pt', 'en'] as const;
export type Lang = (typeof langs)[number];

export const ui = {
  pt: {
    htmlLang: 'pt-BR',
    title: 'Rian Pacheco — Engenheiro de Software e Professor de Tecnologia',
    description: 'Engenheiro de software (Java, Spring Boot e Angular) e professor de tecnologia no CEAP. Portfólio, carreira e processo.',
    duo: ['Dev', 'Professor'], marqueeLabel: 'Linguagens e ferramentas que eu domino', nav: { about: 'Sobre', career: 'Carreira', teacher: 'Professor', work: 'Trabalhos', faq: 'FAQ', contact: 'Contato' },
    dock: 'Atalhos', menu: 'Menu', navLabel: 'Principal', theme: 'Alternar tema', skip: 'Pular', marqueeAria: 'Tecnologias que uso',
    splashLabel: 'Rian Pacheco',
    pullRefresh: 'Atualizando…',
    liquid: { done: 'Copiado' }, // botões de copiar (scripts/liquid.ts)
    loading: 'Carregando…', // véu com carregador dos botões do Hero (main.ts)
    // TEXTOS DE EXEMPLO do hero (só dados confirmados). O Rian edita um por um.
    hero: {
      title: ['Desenvolvedor', 'Full Stack'], // cada item é uma linha do título
      text: 'Sou o {{w:Rian Pacheco}}. Backend em Java e Spring Boot com SQL/Oracle; frontend em Angular, TypeScript e React.',
      cta1: 'Ver trabalhos', cta2: 'Contato',
      asideTitle: 'Código e sala de aula',
      asideText: 'Estudo Análise e Desenvolvimento de Sistemas na FIAP e sou auxiliar pedagógico no CEAP. Com o Maze, venci a FeCEAP 2024.',
      photoAlt: 'Retrato de Rian Pacheco',
    },
    about: { statement: 'Gosto de entender o problema antes de escrever a primeira linha de código e de acompanhar a solução até quem vai usá-la.' },
  },
  en: {
    htmlLang: 'en',
    title: 'Rian Pacheco — Software Engineer and Tech Teacher',
    description: 'Software engineer (Java, Spring Boot and Angular) and tech teacher at CEAP. Portfolio, career and process.',
    duo: ['Dev', 'Teacher'], marqueeLabel: 'Languages & tools I work with', nav: { about: 'About', career: 'Career', teacher: 'Teacher', work: 'Work', faq: 'FAQ', contact: 'Contact' },
    dock: 'Shortcuts', menu: 'Menu', navLabel: 'Main', theme: 'Toggle theme', skip: 'Skip', marqueeAria: 'Technologies I use',
    splashLabel: 'Rian Pacheco',
    pullRefresh: 'Updating…',
    liquid: { done: 'Copied' },
    loading: 'Loading…',
    // SAMPLE hero copy (confirmed facts only).
    hero: {
      title: ['Full Stack', 'Developer'],
      text: "I'm {{w:Rian Pacheco}}. Backend with Java and Spring Boot on SQL/Oracle; frontend with Angular, TypeScript and React.",
      cta1: 'See my work', cta2: 'Contact',
      asideTitle: 'Code and classroom',
      asideText: "I study Systems Analysis and Development at FIAP and work as a teaching assistant at CEAP. With Maze, I won FeCEAP 2024.",
      photoAlt: 'Portrait of Rian Pacheco',
    },
    about: { statement: 'I like to understand the problem before writing the first line of code, and to follow the solution all the way to the people who use it.' },
  },
} as const;
