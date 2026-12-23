// Perguntas frequentes (PT e EN). PLACEHOLDER: o Rian revisa perguntas e respostas AQUI, sem mexer no layout.
// Regra: resposta só com fato do perfil (material/textos/perfil-textos.md); o que não se sabe fica `tbc: true` e aparece "(a confirmar)".
// Sem FAQPage JSON-LD por enquanto (pedido do Rian).
import type { Lang } from '../i18n/ui';

export interface Faq { id: string; tbc: boolean; pt: { q: string; a: string }; en: { q: string; a: string } }

export const faqs: Faq[] = [
  { id: 'tech', tbc: true,
    pt: { q: 'Quais tecnologias você usa?', a: 'Java, Spring Boot e Angular no dia a dia; Looker Studio e Google Apps Script em dashboards e automações. Escolho a ferramenta pelo problema.' },
    en: { q: 'Which technologies do you use?', a: 'Java, Spring Boot and Angular day to day; Looker Studio and Google Apps Script for dashboards and automations. I pick the tool for the problem.' } },
  { id: 'process', tbc: true,
    pt: { q: 'Qual é o seu processo de trabalho?', a: 'Entender o problema antes da primeira linha de código, trabalhar em todas as camadas (banco, API, interface) e acompanhar a solução até quem vai usá-la. Uso IA no ciclo, sempre validando o que ela gera.' },
    en: { q: 'What is your work process?', a: 'Understand the problem before the first line of code, work across every layer (database, API, interface) and follow the solution to the people who use it. I use AI throughout, always validating what it generates.' } },
  { id: 'teacher', tbc: true,
    pt: { q: 'Como é o seu trabalho como professor no CEAP?', a: 'Dou aulas de robótica, computação e programação e já conduzi turmas com Scrum. Detalhes das turmas a definir.' },
    en: { q: 'What is your work as a teacher at CEAP like?', a: "I teach robotics, computing and programming, and I've run classes using Scrum. Class details to be defined." } },
  { id: 'freela', tbc: true,
    pt: { q: 'Você trabalha como freelancer ou só CLT?', a: 'Resposta do Rian.' },
    en: { q: 'Do you freelance or only take full-time jobs?', a: "Rian's answer." } },
  { id: 'start', tbc: true,
    pt: { q: 'Como começar um projeto com você?', a: 'Resposta do Rian (primeiro contato, conversa, proposta).' },
    en: { q: 'How do we start a project together?', a: "Rian's answer (first contact, call, proposal)." } },
  { id: 'deadline', tbc: true,
    pt: { q: 'Qual o prazo típico de um projeto?', a: 'Resposta do Rian.' },
    en: { q: 'What is a typical project timeline?', a: "Rian's answer." } },
  { id: 'english', tbc: true,
    pt: { q: 'Você atende em inglês?', a: 'Resposta do Rian (o site já está em português e inglês).' },
    en: { q: 'Can we work in English?', a: "Rian's answer (the site is already in Portuguese and English)." } },
  { id: 'contact', tbc: true,
    pt: { q: 'Como entro em contato?', a: 'Pelos canais da seção Contato, logo abaixo.' },
    en: { q: 'How do I get in touch?', a: 'Through the channels in the Contact section, right below.' } },
];

export const faqText = {
  pt: { title: 'Perguntas {{w:frequentes}}', tbc: '(a confirmar)',
    mock: 'Mockup: perguntas e respostas são placeholder; o Rian revisa todas.' },
  en: { title: 'Frequently asked {{w:questions}}', tbc: '(to be confirmed)',
    mock: 'Mockup: questions and answers are placeholders; Rian will review them all.' },
} as const;

export const faqsFor = (lang: Lang) => faqs.map((f) => ({ id: f.id, tbc: f.tbc, ...f[lang] }));
