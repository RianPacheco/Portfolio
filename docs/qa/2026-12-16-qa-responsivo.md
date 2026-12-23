# QA responsivo e acessibilidade — 2026-12-16/17

Escopo: `/pt/`, `/en/`, `/pt/carreira-c/` em 1920x1080, 1440x800, 1280x720, 1024x768, 820x1100, 390x780 e 360x640, temas claro e escuro, com rolagem da página inteira. Mais: teclado, toque (iPhone/Android), paisagem (844x390, 667x375), `prefers-reduced-motion`, splash, menu.
Prints (jpg, ~200): `material\qa-prints\` (`<rota>_<largura>x<altura>_<tema>_<n>.jpg`, `toque_*`, `reduced_*`, `splash_*`, `teclado_foco_1440.jpg`; `*_menu_fix.jpg` = menu depois da correção).
Sem commit/push. Build: `npm run build` sem erros e sem avisos (3 páginas).

## O que estava OK
- Sem rolagem horizontal em nenhuma combinação (rota x viewport x tema). Nenhum elemento fora da tela.
- Sem erro de console, sem requisição falha (4xx/5xx), todas as imagens e fontes carregam.
- Cursor customizado fica desligado em toque (`has-cursor` ausente, `display:none`). Régua (Hourglass) some < 700 px.
- `prefers-reduced-motion`: sem splash, hero visível, Carreira vertical, FAB aparece sem animação, régua oculta.
- Hero com `100svh`/`min-height` aguenta 360x640 e paisagem (rola normalmente).
- Splash: skip por toque funciona, não repete ao recarregar (correção do outro agente confirmada).

## Problemas encontrados e corrigidos

| Sev. | Problema | Correção |
|---|---|---|
| Alta | Foco por teclado INVISÍVEL em botões com `all: unset` (tema, menu do header, FAB, "Pular" da splash): o `:focus-visible` global perdia na especificidade | `global.css`: `outline ... !important` |
| Alta | Menu em tela baixa (celular na horizontal, 390/375 px de altura): lista "CONTATO" sobrepunha os controles de tema/idioma | `Menu.astro`: `@media (max-height:520px)` com fonte por `vh`, paddings menores e controles ao lado do FAB |
| Média | Contraste: `--mute` claro `#6b7080` sobre `#ebebeb` = 4,14:1 (texto do hero, "foto do Rian", rótulos) | `--mute` claro `#5e6474` = 4,96:1 (visual quase igual); idem na seção invertida |
| Média | Anel de foco laranja `#ff5a36` sobre cinza claro = 2,6:1 (< 3:1) | novo token `--focus` por tema/seção (claro `#c23a1b` = 4,5:1); menu e splash mantêm o laranja (fundo escuro) |
| Média | Modal do menu: foco "vazava" para o conteúdo atrás (Tab chegava em "Ver trabalhos") | `main.ts`: `inert` no `<main>` enquanto o menu está aberto |
| Média | Splash com `aria-hidden` no container, mas contendo botão focável ("Pular") | `aria-hidden` só no SVG e no rótulo; botão com área de 76x47 px |
| Média | Alvos de toque < 44 px: links de idioma (32x22), "Falar comigo" (23 px), "Pular", barra do mockup carreira-c (39 px) | área clicável estendida por `::after` (sem mudar o visual): idioma 44 px de altura, link do hero 47 px; mockup `min-height:44px` |
| Baixa | Links de idioma sem nome acessível além de `title` | `aria-label` + `lang` em cada bandeira |
| Baixa | `<nav aria-label="Principal">` fixo em PT na página EN | `ui.navLabel` (`Principal`/`Main`) |
| Baixa | Rodapé do menu com `opacity:.5` (~4:1) | `.65` |
| Baixa | CLS 0,01 no carregamento (canvas da régua sem tamanho no CSS) | `Hourglass.astro`: `width:24px;height:100vh` |
| Baixa | Sem fallback CSS para reduced-motion quando o JS não roda | `@media (prefers-reduced-motion)` zera transições/animações CSS |
| SEO | `/pt/carreira-c/` tinha canonical e hreflang apontando para a home | `Base.astro` aceita `path` e `noindex`; mockup: canonical próprio, `noindex,follow`, sem hreflang |
| SEO | Faltavam `og:url`, `og:site_name`, `twitter:*`, `theme-color`, `inLanguage` no JSON-LD | adicionados em `Base.astro` (por idioma) |
| SEO | Sem `robots.txt` e `sitemap.xml` | criados em `public/` (sitemap estático com hreflang pt-BR/en) |

Arquivos editados: `styles/global.css`, `layouts/Base.astro` (só o `<head>`/props; o agente da Carreira também mexe nele, convém conferir o merge), `components/{Controls,Hero,Hourglass,Menu,Splash,Header,Fab}.astro`, `scripts/main.ts` (1 linha), `i18n/ui.ts`, `pages/pt/carreira-c.astro` (props + CSS da barra), `public/robots.txt`, `public/sitemap.xml`.
Reverificado depois das edições: foco visível em todos os controles, menu sem sobreposição em 4 telas de toque, sem overflow, sem erros de console, CLS do hourglass zerado, build limpo.

## Reportado (não editei)

**Agente Carreira (CareerH/CareerV/career.ts/carreira.ts)**
1. CLS ~1,0 em >= 1024 px: entrada `.stage-h` (CareerH.astro:65, pin em career.ts:267-272) desloca a página inteira quando o pin ativa (medido em scrollY ~3200 com rolagem em saltos de 640 px). Pode ser artefato de salto instantâneo; confirmar com rolagem do Lenis. Se real: reservar altura/`pinSpacing` estável, evitar `anticipatePin` mal calibrado.
2. Alvos de toque 40 px de altura: links "Código no GitHub ↗" e "Ver a opção C (lista)" (CareerV/Career, 820 px e abaixo; ex.: 153x40, 174x40). Subir para `min-height:44px`.
3. Em celular o FAB (62 px, canto inferior direito) cobre o fim do texto dos cards da Carreira vertical (print `pt_390x780_dark_06.jpg`: "...30 professores" sob o botão). Sugestão: `padding-right` extra nos cards ou aceitar (o botão some ao subir).
4. Contraste: o verificador automático acusou texto da Carreira/Sobre, mas é falso positivo (fundo em transição `.invert`). Cabe conferir manualmente `.tbc "(a confirmar)"` e `span.sr-only` (só leitor de tela, ok). Tokens `--mute`/`--fg` nos dois temas passam AA depois da correção.
5. Imagens `logo-ceap.png` em CareerV usam `loading="lazy"` e ficam `display:none` em desktop: normal, só nota.

**Agente figura (About.astro / figure.ts / public/figure)**: testado nos dois temas em 1024 e 390: sem overflow, sem erro de console, figura carrega (prints `pt_1024x768_*_03.jpg`, `pt_390x780_dark_03.jpg`). Sem bugs de responsividade encontrados. Nota: em `pt_390x780_dark_03` o cursor aparece sobre a figura apenas porque o contexto do script não era de toque.

## Observações de design (não mexi, decisão do Rian)
- Foto do hero ainda é placeholder ("foto do Rian").
- Sem `og:image` (não há imagem 1200x630 no projeto): preview ao compartilhar sai sem imagem.
- Sem página 404 e sem rota `/` além do redirect para `/pt/`.
- `user-select:none` global e scrollbar oculta (`scrollbar-width:none`): escolha deliberada, mas ruim para quem copia texto e para quem usa a barra como indicador.
- Os 3 botões do header (tema, idiomas, menu) são de 44 px de altura; a largura dos dois links de idioma ainda é ~34 px cada (AA de 24 px ok, abaixo dos 44 px recomendados).
- `initHourglass` roda o ticker mesmo com o canvas oculto (< 700 px): custo pequeno, mas dá para pular o init nesses casos.
