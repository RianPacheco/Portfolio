// Dados do Contato e do Rodapé (PT e EN). O Rian troca canais/links AQUI sem mexer no layout.
// Sem currículo no site (decisão do Rian, 2026-12-17).
// `value: null` = ainda não informado: aparece "(a confirmar)" e NÃO vira link (nada de URL ou e-mail inventado).
import type { Lang } from '../i18n/ui';

export interface Channel { id: 'email' | 'linkedin' | 'github'; label: { pt: string; en: string }; value: string | null; href: string | null; copy?: boolean }

export const channels: Channel[] = [
  { id: 'email', label: { pt: 'E-mail', en: 'Email' }, value: ['rianpacheco.connect', 'gmail.com'].join('@'), href: null, copy: true }, // confirmado pelo Rian; sem mailto (antispam simples: texto + botão Copiar)
  { id: 'linkedin', label: { pt: 'LinkedIn', en: 'LinkedIn' }, value: 'linkedin.com/in/rian-pacheco', href: 'https://www.linkedin.com/in/rian-pacheco/' }, // confirmado pelo Rian (2026-12-17)
  { id: 'github', label: { pt: 'GitHub', en: 'GitHub' }, value: 'github.com/rianpacheco', href: 'https://github.com/rianpacheco' },
];

export const contactText = {
  pt: {
    // chamada: texto-exemplo (o Rian escolhe a frase final)
    title: ['Vamos', '{{w:conversar?}}'], sample: 'texto-exemplo',
    status: 'Disponibilidade', copy: 'Copiar', send: 'Enviar e-mail', tbc: '(a confirmar)',
    mock: 'Mockup: a chamada é texto-exemplo; canais sem dado aparecem como "(a confirmar)".',
  },
  en: {
    title: ["Let's", '{{w:talk?}}'], sample: 'sample text',
    status: 'Availability', copy: 'Copy', send: 'Send email', tbc: '(to be confirmed)',
    mock: 'Mockup: the headline is sample text; channels without data are marked "(to be confirmed)".',
  },
} as const;

// Rodapé (redesenho 2026-12-17, inspiração: rodapé do site do Lando Norris, sem elemento central e sem marquee por ora).
// O Rian troca AQUI: a chamada, o destino do botão, as redes e as páginas legais. Arte de fundo: public/footer/arte.svg.
// BOTÃO: LinkedIn de `channels`. Quando houver Linktree, troque `ctaHref` (uma linha). Se ficar null, o botão cai em #contato.
const linkedin = channels.find((c) => c.id === 'linkedin');
export const ctaHref: string | null = linkedin?.href ?? null;
// Redes do rodapé: o item só aparece se `url` não for vazia (nada de perfil inventado). Instagram: o Rian ainda não passou o @.
export const socials: { id: 'linkedin' | 'github' | 'instagram'; label: string; url: string }[] = [
  { id: 'linkedin', label: 'LinkedIn', url: linkedin?.href ?? '' },
  { id: 'github', label: 'GitHub', url: channels.find((c) => c.id === 'github')?.href ?? '' },
  { id: 'instagram', label: 'Instagram', url: '' }, // preencher quando o Rian passar o perfil
];
export const legalPaths = {
  pt: { privacy: '/pt/privacidade/', terms: '/pt/termos/' },
  en: { privacy: '/en/privacy/', terms: '/en/terms/' },
} as const;

export const footerText = {
  pt: {
    nav: 'Páginas', profiles: 'Redes', site: 'Rodapé', top: 'Voltar ao topo', home: 'Início',
    sig: 'Assinatura de Rian Pacheco', headline: 'Vamos conversar?', cta: 'Entre em contato',
    rights: 'Rian Pacheco', privacy: 'Política de Privacidade', terms: 'Termos', legal: 'Informações legais',
  },
  en: {
    nav: 'Pages', profiles: 'Social', site: 'Footer', top: 'Back to top', home: 'Home',
    sig: 'Signature of Rian Pacheco', headline: "Let's talk?", cta: 'Get in touch',
    rights: 'Rian Pacheco', privacy: 'Privacy Policy', terms: 'Terms', legal: 'Legal information',
  },
} as const;

export const channelsFor = (lang: Lang) => channels.map((c) => ({ ...c, label: c.label[lang] }));
