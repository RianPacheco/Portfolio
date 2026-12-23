# Identidade visual — Portfólio pessoal do Rian Pacheco

> Preenchido pelo Claude em 2026-12-15 a partir da foto e do banner do LinkedIn do Rian (print em `material/imagens/linkedin-topo-perfil-2026-12-15.png`). Itens "a definir" aguardam as referências visuais que o Rian vai mandar.

## Essência
- Em 3 palavras: **profissional, sóbrio, humano** (a definir com as referências).
- Público: recrutadores, tech leads, gestores de educação, e quem quer conhecer o Rian como pessoa, desenvolvedor e professor.
- O que NÃO pode parecer: template genérico de portfólio, vitrine de "stack", site de agência, exagero que atrapalhe a leitura.
- Identidade pessoal (pessoa física, não empresa): a assinatura e o rosto do Rian são parte da marca.

## Cores (extraídas do banner e da foto do LinkedIn; ajustar com as referências)
| Papel | Hex | Observação |
|---|---|---|
| Fundo | `#EBEBEB` | cinza claro neutro do banner (levemente quente: `#E8E8E6`) |
| Tinta / primária escura | `#1C2130` | azul-marinho quase preto da camisa da foto |
| Texto | `#1C2130` | mesma tinta; contraste alto com o fundo |
| Superfície | `#F5F5F3` (sugestão) | cartões e seções elevadas |
| Fundo escuro (se houver modo escuro) | `#12151F` (sugestão) | derivado da tinta |
| Destaque (accent) | **a definir** | banner e foto são monocromáticos; escolher 1 cor a partir das referências |
| Sucesso / alerta / erro | padrão do design system | só em formulários |
- Modo escuro? a definir (recomendação: claro como padrão e escuro opcional).

## Tipografia
- Títulos: **a definir** (sugestão: sans geométrica/neo-grotesca de peso médio, com tracking fechado) 
- Corpo: sans legível (a definir)
- Assinatura / acento: a assinatura manuscrita "RP" do banner como elemento gráfico (vetorizar a partir do arquivo original do Rian)
- Mono: opcional para detalhes técnicos
- Escala: base 16 px, razão 1.25 (padrão)

## Forma e espaço
- Estética de banner: fundo claro com **textura sutil de linhas/rabisco**, bastante respiro.
- Raio de borda: suave (8 px) a definir; sombras: nenhuma ou muito sutis.
- Densidade: arejada. Grid editorial, largura máxima ~1200 px.
- Foto: retrato em fundo neutro (olive/cinza); usar com recorte limpo e, se possível, a mesma luz da foto atual.

## Movimento (animações) — foco do projeto
- Personalidade: a definir pelas referências; ponto de partida **fluida e precisa**, de ritmo calmo (sofisticada, não chamativa).
- Easing de partida: `cubic-bezier(.22,1,.36,1)`; duração: micro 150 ms · UI 250 ms · cena 600–900 ms.
- Momentos de destaque a considerar: abertura com a **assinatura "RP" sendo desenhada**, revelações ao rolar (timeline da carreira), transições entre páginas, cursor/hover sutil, linha do tempo "para onde vou".
- Bibliotecas: preferência GSAP e/ou Motion; CSS puro onde bastar. Lottie/WebGL só se as referências pedirem.
- Regras: respeitar `prefers-reduced-motion`; animar só `transform`/`opacity`; 60 fps.

## Referências
- **Aguardando o Rian** (sites de portfólio de que gosta, com o motivo: movimento, cor, tipografia). Colocar links e prints em `material/referencias/`.

## Assets
- Foto de perfil: o Rian fornece o arquivo original em `material/imagens/`.
- Assinatura "RP": arquivo original em `material/logos-e-assinatura/` (o print do LinkedIn serve só de referência).
- Ícones: biblioteca a definir.
