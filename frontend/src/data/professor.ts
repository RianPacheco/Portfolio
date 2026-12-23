// Dados da seção Professor (PT e EN). Fonte: material/textos/perfil-textos.md.
// O Rian troca textos/fotos AQUI sem mexer no layout. `tbc` = ainda a confirmar (aparece marcado "(a confirmar)").
// Regra: nada inventado. Fotos de aula: sem rosto de alunos (LGPD) até haver autorização.
import type { Lang } from '../i18n/ui';

export interface ClassItem { id: string; photo?: string; pt: { t: string; x: string; tbc?: string }; en: { t: string; x: string; tbc?: string } }
export interface Stat { n: number; prefix?: string; suffix?: string; pt: string; en: string }

// Fotos: coloque o arquivo em public/professor/ e preencha `photo` (ex.: '/professor/robotica.webp'). Sem foto = placeholder.
export const classes: ClassItem[] = [
  { id: 'robotica',
    pt: { t: 'Robótica', x: 'O que a turma constrói nas aulas.', tbc: 'conteúdo e foto da aula' },
    en: { t: 'Robotics', x: 'What the class builds in the lessons.', tbc: 'lesson content and photo' } },
  { id: 'computacao',
    pt: { t: 'Computação', x: 'O que a turma aprende nas aulas.', tbc: 'conteúdo e foto da aula' },
    en: { t: 'Computing', x: 'What the class learns in the lessons.', tbc: 'lesson content and photo' } },
  { id: 'programacao',
    pt: { t: 'Programação', x: 'O que a turma programa nas aulas.', tbc: 'conteúdo e foto da aula' },
    en: { t: 'Programming', x: 'What the class codes in the lessons.', tbc: 'lesson content and photo' } },
];

// Bastidores: trabalho de dados/automação no CEAP (fato do perfil). Os números sobem ao entrar na tela.
export const stats: Stat[] = [
  { n: 700, prefix: '~', pt: 'alunos apoiados', en: 'students supported' },
  { n: 30, pt: 'professores', en: 'teachers' },
];

export const teacherText = {
  pt: {
    title: 'Professor de tecnologia',
    statement: 'Ensinar me fez explicar, documentar e alinhar expectativas com quem usa o sistema.',
    lead: 'Sou professor de tecnologia no CEAP, com aulas de robótica, computação e programação.',
    scrum: 'Já conduzi turmas com Scrum',
    tbc: '(a confirmar)',
  },
  en: {
    title: 'Tech teacher',
    statement: 'Teaching has taught me to explain, document and align expectations with the people who use the system.',
    lead: "I'm a tech teacher at CEAP, teaching robotics, computing and programming.",
    scrum: "I've run classes using Scrum",
    tbc: '(to be confirmed)',
  },
} as const;

export const classesFor = (lang: Lang) => classes.map((c) => ({ id: c.id, photo: c.photo, ...c[lang] }));
