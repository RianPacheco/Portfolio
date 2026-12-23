// Dados da seção Carreira (PT e EN). Fonte: material/textos/perfil-textos.md.
// O Rian troca textos/datas AQUI sem mexer no layout. `tbc` = ainda a confirmar (aparece marcado no mockup).
// Regra: nada de cargo, data ou empresa inventados. Itens com `sample: true` são texto-exemplo.
import type { Lang } from '../i18n/ui';

export type Lane = 'school' | 'work';
export interface Copy {
  period: string;            // texto do período
  title: string;
  org: string;
  summary: string;           // uma linha, visível fechado
  detail: string[];          // parágrafos, visíveis ao expandir
  tbc?: string;              // o que falta confirmar (mostra selo "(a confirmar)")
}
export interface Entry {
  id: string;
  lane: Lane;                // escola/estudo x trabalho/ensino
  year: number;              // ano em que o item começa (define o bloco)
  yearEnd?: number | 'now';  // usado na opção C (rótulo de ano)
  now?: boolean;             // em andamento
  sample?: boolean;          // texto-exemplo (mockup)
  pt: Copy;
  en: Copy;
}

export const entries: Entry[] = [
  {
    id: 'tecnico', lane: 'school', year: 2023, yearEnd: 2025,
    pt: { period: '2023 — 2025', title: 'Técnico integrado em TI', org: 'CEAP',
      summary: 'Ensino médio integrado ao curso técnico em Tecnologia da Informação.',
      detail: ['Curso técnico integrado em TI no CEAP, de 2023 a 2025.'],
      tbc: 'meses de início e fim' },
    en: { period: '2023 — 2025', title: 'Integrated technical course in IT', org: 'CEAP',
      summary: 'High school integrated with a technical course in Information Technology.',
      detail: ['Integrated technical course in IT at CEAP, from 2023 to 2025.'],
      tbc: 'start and end months' },
  },
  {
    id: 'maze', lane: 'school', year: 2024, yearEnd: 2024,
    pt: { period: '2024', title: 'Maze, líder do projeto', org: 'FeCEAP',
      summary: '1º lugar na avaliação técnica e melhor projeto da feira.',
      detail: ['Liderei o Maze, projeto premiado na FeCEAP: 1º lugar na avaliação técnica e melhor projeto da feira.'] },
    en: { period: '2024', title: 'Maze, project lead', org: 'FeCEAP',
      summary: '1st place in technical evaluation and Best Project of the fair.',
      detail: ["I led Maze, an award-winning project at CEAP's science fair (FeCEAP): 1st place in technical evaluation and Best Project of the fair."] },
  },
  {
    id: 'estagio', lane: 'work', year: 2024, yearEnd: 2025,
    pt: { period: 'abr/2024 — fev/2025', title: 'Auxiliar de TI (estágio)', org: 'Alfaiate do Aço',
      summary: 'Migração de um sistema web para Angular, com 30% menos tempo de carregamento.',
      detail: ['Participei da migração de um sistema web para Angular, com 30% menos tempo de carregamento.'] },
    en: { period: 'Apr 2024 — Feb 2025', title: 'IT Assistant (internship)', org: 'Alfaiate do Aço',
      summary: 'Migration of a web system to Angular, cutting load time by 30%.',
      detail: ['I helped migrate a web system to Angular, cutting load time by 30%.'] },
  },
  {
    id: 'auxiliar', lane: 'work', year: 2025, yearEnd: 'now', now: true,
    pt: { period: 'abr/2025 — atual', title: 'Auxiliar pedagógico', org: 'CEAP',
      summary: 'Dashboards e automações que apoiam cerca de 700 alunos e 30 professores.',
      detail: ['Criei dashboards no Looker Studio e automações com Google Apps Script que apoiam cerca de 700 alunos e 30 professores, respeitando a LGPD.'] },
    en: { period: 'Apr 2025 — present', title: 'Teaching Assistant', org: 'CEAP',
      summary: 'Dashboards and automations supporting about 700 students and 30 teachers.',
      detail: ["I built Looker Studio dashboards and Google Apps Script automations that support about 700 students and 30 teachers, in line with Brazil's LGPD."] },
  },
  {
    id: 'fiap', lane: 'school', year: 2025, yearEnd: 2027, now: true,
    pt: { period: 'ago/2025 — ago/2027 (previsto)', title: 'Análise e Desenvolvimento de Sistemas', org: 'FIAP',
      summary: 'Graduação em andamento; término previsto para ago/2027.',
      detail: ['Graduação em Análise e Desenvolvimento de Sistemas na FIAP. Agosto de 2027 é a data prevista de término do curso.'] },
    en: { period: 'Aug 2025 — Aug 2027 (expected)', title: 'Systems Analysis and Development', org: 'FIAP',
      summary: 'Degree in progress; expected to finish in Aug 2027.',
      detail: ['Systems Analysis and Development degree at FIAP. August 2027 is the expected end date of the course.'] },
  },
  {
    id: 'professor', lane: 'work', year: 2026, yearEnd: 'now', now: true,
    pt: { period: 'jan/2026 — atual', title: 'Professor de tecnologia', org: 'CEAP',
      summary: 'Aulas de robótica, computação e programação.',
      detail: ['Professor de tecnologia no CEAP, com aulas de robótica, computação e programação. Já conduzi turmas com Scrum.'] },
    en: { period: 'Jan 2026 — present', title: 'Technology Teacher', org: 'CEAP',
      summary: 'Robotics, computing and programming classes.',
      detail: ["Tech teacher at CEAP, teaching robotics, computing and programming. I've run classes using Scrum."] },
  },
  {
    id: 'oracle', lane: 'school', year: 2026, yearEnd: 2026, sample: true,
    pt: { period: 'ano a confirmar', title: 'Certificação Oracle', org: 'Oracle',
      summary: 'Texto-exemplo: nome e ano do certificado ainda não estão no perfil.',
      detail: ['Texto-exemplo para mostrar como um certificado entra na linha do tempo. Trocar pelo nome oficial e pela data.'],
      tbc: 'nome do certificado e ano' },
    en: { period: 'year to be confirmed', title: 'Oracle certification', org: 'Oracle',
      summary: 'Sample text: certificate name and year are not in the profile yet.',
      detail: ['Sample text showing how a certificate fits in the timeline. Replace with the official name and date.'],
      tbc: 'certificate name and year' },
  },
  {
    id: 'fim-fiap', lane: 'school', year: 2027, yearEnd: 2027,
    pt: { period: 'ago/2027 (previsto)', title: 'Término previsto da graduação', org: 'FIAP',
      summary: 'Data prevista de conclusão do curso.',
      detail: ['Data prevista para o fim do curso de Análise e Desenvolvimento de Sistemas.'] },
    en: { period: 'Aug 2027 (expected)', title: 'Expected graduation', org: 'FIAP',
      summary: 'Expected course completion date.',
      detail: ['Expected end date of the Systems Analysis and Development course.'] },
  },
];

export const years = [...new Set(entries.map((e) => e.year))].sort();

export const careerText = {
  pt: {
    id: 'carreira', kicker: 'Carreira', title: 'Estudo e trabalho, em {{w:paralelo}}.',
    lead: 'Quase tudo aconteceu ao mesmo tempo: escola, estágio, trabalho e faculdade. Toque num cartão para ver o detalhe.',
    laneSchool: 'Escola e estudo', laneWork: 'Trabalho e ensino',
    now: 'atual', tbc: '(a confirmar)', sample: 'texto-exemplo', open: 'Abrir detalhes', close: 'Fechar detalhes',
    missing: 'Falta confirmar', github: 'Código no GitHub', mockC: 'Ver a opção C (lista)', back: 'Voltar ao site',
    mock: 'Mockup: dados reais do perfil; o que falta aparece como "(a confirmar)".',
  },
  en: {
    id: 'carreira', kicker: 'Career', title: 'Study and work, in {{w:parallel}}.',
    lead: 'Almost everything happened at the same time: school, internship, work and university. Tap a card for details.',
    laneSchool: 'School and study', laneWork: 'Work and teaching',
    now: 'now', tbc: '(to be confirmed)', sample: 'sample text', open: 'Show details', close: 'Hide details',
    missing: 'Still to confirm', github: 'Code on GitHub', mockC: 'See option C (list)', back: 'Back to site',
    mock: 'Mockup: real profile data; anything missing is marked "(to be confirmed)".',
  },
} as const;

export const links = { github: 'https://github.com/rianpacheco' };

export const forLang = (lang: Lang) => entries.map((e) => ({ ...e, ...e[lang] }));

// ---------------------------------------------------------------------------------------------
// LINHA DO TEMPO (desktop, CareerT.astro + scripts/career-t.ts; ref. Tracing Art / Getty): UM período por ANO, em ordem.
// Cada período: imagem central + imagens de fundo + legenda + texto. O ano grande do rodapé da cena troca quando a rolagem chega nele.
//   year     = ano mostrado no indicador (vem das `entries`; nada inventado). `ids` = entries agrupadas no período.
//   caption  = legenda (abaixo da imagem) · when = período por extenso · text = 1–2 frases.
//   sample   = TEXTO DE EXEMPLO (só dados confirmados das entries); o agente de copywriting vai lapidar. Não aparece para o visitante.
//   alt      = descrição da foto central (preencher quando a foto chegar; vazio = decorativa).
// IMAGENS: public/carreira/<id>/central.webp (4:5) e public/carreira/<id>/fundo-1..6.webp. Se o arquivo existir no build, é usado;
//   senão entra um cartão placeholder. Ver public/carreira/README.md.
// Fora, de propósito: `oracle` (sample, ano a confirmar) não entra como ano até o Rian confirmar.
// ---------------------------------------------------------------------------------------------
export interface PeriodCopy { caption: string; when: string; text: string; alt?: string }
export interface Period { id: string; year: number; expected?: boolean; ids: string[]; sample?: boolean; pt: PeriodCopy; en: PeriodCopy }

export const timeline: Period[] = [
  { id: '2023', year: 2023, ids: ['tecnico'], sample: true,
    pt: { caption: 'Técnico integrado em TI, CEAP', when: '2023 — 2025', text: 'O começo: ensino médio integrado ao curso técnico em Tecnologia da Informação, no CEAP.' },
    en: { caption: 'Integrated technical course in IT, CEAP', when: '2023 — 2025', text: 'The beginning: high school integrated with a technical course in Information Technology, at CEAP.' } },
  { id: '2024', year: 2024, ids: ['maze', 'estagio'], sample: true,
    pt: { caption: 'Maze, FeCEAP · Auxiliar de TI, Alfaiate do Aço', when: '2024 · abr/2024 — fev/2025', text: 'Liderei o Maze, melhor projeto da FeCEAP. No mesmo ano, o primeiro estágio: a migração de um sistema web para Angular, com 30% menos tempo de carregamento.' },
    en: { caption: 'Maze, FeCEAP · IT Assistant, Alfaiate do Aço', when: '2024 · Apr 2024 — Feb 2025', text: 'I led Maze, Best Project of the FeCEAP fair. The same year, my first internship: migrating a web system to Angular, cutting load time by 30%.' } },
  { id: '2025', year: 2025, ids: ['auxiliar', 'fiap'], sample: true,
    pt: { caption: 'Auxiliar pedagógico, CEAP · ADS, FIAP', when: 'abr/2025 — atual · ago/2025 — ago/2027', text: 'Dashboards e automações que apoiam cerca de 700 alunos e 30 professores. E, em paralelo, o início da graduação em Análise e Desenvolvimento de Sistemas.' },
    en: { caption: 'Teaching Assistant, CEAP · Systems Analysis and Development, FIAP', when: 'Apr 2025 — present · Aug 2025 — Aug 2027', text: 'Dashboards and automations supporting about 700 students and 30 teachers. And, at the same time, the start of my degree in Systems Analysis and Development.' } },
  { id: '2026', year: 2026, ids: ['professor'], sample: true,
    pt: { caption: 'Professor de tecnologia, CEAP', when: 'jan/2026 — atual', text: 'Comecei a dar aulas de robótica, computação e programação, sem parar a faculdade.' },
    en: { caption: 'Technology Teacher, CEAP', when: 'Jan 2026 — present', text: 'I started teaching robotics, computing and programming, while still at university.' } },
  { id: '2027', year: 2027, expected: true, ids: ['fim-fiap'], sample: true,
    pt: { caption: 'Licenciatura em Computação, Claretiano · conclusão na FIAP', when: '2027 (previsto)', text: 'Começo a licenciatura em Computação na Claretiano e, em agosto, concluo Análise e Desenvolvimento de Sistemas na FIAP. Aulas e tecnologia seguem juntas.' },
    en: { caption: 'Teaching degree in Computing, Claretiano · FIAP graduation', when: '2027 (expected)', text: 'I start a teaching degree in Computing at Claretiano and, in August, finish Systems Analysis and Development at FIAP. Teaching and technology keep going together.' } },
];

export const timelineText = {
  pt: { label: 'Linha do tempo da carreira', photo: 'foto', year: 'Ano', expected: 'previsto' },
  en: { label: 'Career timeline', photo: 'photo', year: 'Year', expected: 'expected' },
} as const;
