// Faixa de tecnologias (components/Marquee.astro). `icone` = slug do arquivo public/tech/<slug>.svg.
// Os SVGs das logos ainda NAO existem: enquanto o arquivo faltar, o item mostra o nome em caixa alta (fallback).
// Para ativar: coloque o SVG em public/tech/<slug>.svg (viewBox proporcional, de preferencia monocromatico com fill="currentColor").
export interface Tecnologia { nome: string; icone: string; cor: string; corClara?: string } // cor = cor original da marca (destaque/hover); corClara = variante com mais contraste no tema claro
export const tecnologias: Tecnologia[] = [
  { nome: 'HTML', icone: 'html', cor: '#E34F26' },
  { nome: 'CSS', icone: 'css', cor: '#663399' },
  { nome: 'JavaScript', icone: 'javascript', cor: '#F7DF1E' },
  { nome: 'TypeScript', icone: 'typescript', cor: '#3178C6' },
  { nome: 'Astro', icone: 'astro', cor: '#BC52EE' },
  { nome: 'React', icone: 'react', cor: '#61DAFB', corClara: '#149ECA' },
  { nome: 'Angular', icone: 'angular', cor: '#DD0031' },
  { nome: 'Java', icone: 'java', cor: '#ED8B00' },
  { nome: 'Spring Boot', icone: 'spring-boot', cor: '#6DB33F' },
  { nome: 'SQL/Oracle', icone: 'sql-oracle', cor: '#F80000' },
];
