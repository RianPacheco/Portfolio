// Dados da seção Trabalhos (PT e EN). Fonte: material/textos/perfil-textos.md + o que o Rian disse
// (Maze = melhor projeto da FeCEAP 2024; GitHub github.com/rianpacheco).
// O Rian troca/acrescenta projetos AQUI sem mexer no layout. `tbc` = a confirmar; `link: null` = sem link ainda (não inventar URL).
import type { Lang } from '../i18n/ui';

export interface WorkCopy {
  name: string;          // nome do projeto
  kind: string;          // tipo + onde
  role: string;          // papel do Rian
  metric: string;        // número grande da linha (resultado em 1 palavra)
  metricLabel: string;
  result: string;        // uma frase, visível fechada
  problem?: string;      // problema (aparece ao abrir)
  tbc?: string[];        // o que falta confirmar
}
export interface Work {
  id: string;
  year: string;          // ano de início (ou período fechado)
  now?: boolean;         // em andamento (mostra 'atual')
  stack: string[];       // vazio = a confirmar
  link: string | null;   // URL pública do projeto/repositório
  image?: string;        // print em public/trabalhos/ (sem = placeholder)
  pt: WorkCopy;
  en: WorkCopy;
}

export const works: Work[] = [
  { id: 'maze', year: '2024', stack: [], link: null,
    pt: { name: 'Maze', kind: 'Projeto escolar · FeCEAP', role: 'Líder do projeto', metric: '1º', metricLabel: 'avaliação técnica',
      result: 'Liderei o Maze, projeto premiado na FeCEAP: 1º lugar na avaliação técnica e melhor projeto da feira.',
      tbc: ['o que é o Maze e o problema que resolve', 'stack', 'prints', 'link público'] },
    en: { name: 'Maze', kind: 'School project · FeCEAP', role: 'Project lead', metric: '1st', metricLabel: 'technical evaluation',
      result: "I led Maze, an award-winning project at CEAP's science fair (FeCEAP): 1st place in technical evaluation and Best Project of the fair.",
      tbc: ['what Maze is and the problem it solves', 'stack', 'screenshots', 'public link'] } },
  { id: 'ceap-dados', year: '2025', now: true, stack: ['Looker Studio', 'Google Apps Script'], link: null,
    pt: { name: 'Dashboards e automações', kind: 'Trabalho · CEAP', role: 'Auxiliar administrativo', metric: '~700', metricLabel: 'alunos',
      result: 'Dashboards no Looker Studio e automações com Google Apps Script que apoiam cerca de 700 alunos e 30 professores, respeitando a LGPD.',
      tbc: ['prints sem dados pessoais', 'o que cada automação faz'] },
    en: { name: 'Dashboards and automations', kind: 'Work · CEAP', role: 'Administrative assistant', metric: '~700', metricLabel: 'students',
      result: "Looker Studio dashboards and Google Apps Script automations that support about 700 students and 30 teachers, in line with Brazil's LGPD.",
      tbc: ['screenshots without personal data', 'what each automation does'] } },
  { id: 'angular', year: '2024 — 2025', stack: ['Angular'], link: null,
    pt: { name: 'Migração para Angular', kind: 'Estágio · Alfaiate do Aço', role: 'Auxiliar de TI (estágio)', metric: '−30%', metricLabel: 'tempo de carregamento',
      result: 'Participei da migração de um sistema web para Angular, com 30% menos tempo de carregamento.',
      tbc: ['o que fiz na migração', 'se pode mostrar prints'] },
    en: { name: 'Migration to Angular', kind: 'Internship · Alfaiate do Aço', role: 'IT assistant (intern)', metric: '−30%', metricLabel: 'load time',
      result: 'I helped migrate a web system to Angular, cutting load time by 30%.',
      tbc: ['what I did in the migration', 'whether screenshots can be shown'] } },
  { id: 'site', year: '2026', stack: ['Astro', 'GSAP', 'Lenis', 'TypeScript'], link: null,
    pt: { name: 'Este portfólio', kind: 'Projeto pessoal · em construção', role: 'Papel no projeto', metric: 'PT/EN', metricLabel: 'dois idiomas',
      result: 'Site estático em Astro, com animação pelo scroll (GSAP e Lenis), em português e inglês.',
      tbc: ['papel do Rian (design no Figma? código?)', 'link do repositório, se for público'] },
    en: { name: 'This portfolio', kind: 'Personal project · in progress', role: 'Role in the project', metric: 'PT/EN', metricLabel: 'two languages',
      result: 'Static site built with Astro, with scroll-driven animation (GSAP and Lenis), in Portuguese and English.',
      tbc: ["Rian's role (Figma design? code?)", 'repository link, if public'] } },
];

// Certificados: só entra o que o Rian confirmar (nome oficial e ano).
export const certs = [
  { pt: 'Oracle (Associate)', en: 'Oracle (Associate)', tbc: true },
];

export const workText = {
  pt: {
    title: 'Trabalhos', prev: 'Projeto anterior', carousel: 'carrossel', slide: 'slide', next: 'Próximo projeto',
    view: 'Ver', shot: 'print do projeto',
    tbc: '(a confirmar)',
  },
  en: {
    title: 'Work', prev: 'Previous project', carousel: 'carousel', slide: 'slide', next: 'Next project',
    view: 'View', shot: 'project screenshot',
    tbc: '(to be confirmed)',
  },
} as const;

export const worksFor = (lang: Lang) => works.map((w) => ({ ...w, ...w[lang] }));
