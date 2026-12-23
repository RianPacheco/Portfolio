# Arquitetura — Portfólio pessoal do Rian Pacheco

> Preenchido pelo Claude em 2026-12-15 com o que o Rian disse. O que não foi dito está marcado "a definir".

## Problema e objetivo
- **Objetivo:** apresentar o Rian como pessoa física: **desenvolvedor e professor de tecnologia**. Funciona como um portfólio-biografia: trabalhos, carreira, processo e **para onde ele quer chegar** (e o que está fazendo para chegar lá).
- **Público principal:** recrutadores e tech leads; também gestores de educação e quem quer conhecer o Rian.
- **Critério de sucesso:** o visitante entende em poucos segundos quem ele é, vê provas (carreira, projetos, ensino) e consegue ir ao LinkedIn/GitHub/contato. Ser um site que já demonstra capricho técnico, de design e de animação.
- **Não é:** o portfólio da TheSoow (esse é outro projeto, de CNPJ, com estrutura diferente: ver [[TheSoow]] no vault).

## Domínio e relação com o site atual
- Domínio de produção: **devrianpacheco.vercel.app** (o site atual, feito aos 16 anos, será **substituído**).
- O repositório antigo fica em `Desktop\Projetos _ Pessoais\Portfolio`; o novo nasce em `Dev\_studio\projetos\portfolio-pessoal` e vira o repositório de produção. Antes de trocar: copiar/arquivar o antigo (decisão do Rian).

## Escopo
- **MVP (entra):** site de uma página (ou poucas) em **português e inglês**, responsivo, com as seções abaixo, animações cuidadas, SEO básico e links.
- **Depois (fora por enquanto):** blog/notas, área de aulas, formulário com envio próprio, painel administrativo, domínio próprio personalizado.

## Seções (rascunho, a validar com as referências)
| Seção | Conteúdo | Observação |
|---|---|---|
| Abertura (hero) | nome, headline, foto, assinatura "RP" animada | headline: *Engenheiro de Software \| Java, Spring Boot e Angular \| Engenharia de Produto e IA \| Professor de Tecnologia @ CEAP* |
| Sobre | texto do Sobre (PT/EN) | textos prontos em `material/textos/perfil-textos.md` |
| Carreira (linha do tempo) | CEAP técnico → Alfaiate do Aço (estágio de TI) → CEAP (auxiliar administrativo) → CEAP professor; FIAP ADS | animação de rolagem; datas e fatos do LinkedIn |
| Professor | aulas de robótica, computação e programação; Scrum e metodologias ágeis | descrição final só em 2027 (decisão do Rian) |
| Trabalhos e projetos | **poucos e fortes** (Rian pediu para não ter lista grande); Maze (líder, FeCEAP) é o principal | cada um com problema, papel e resultado |
| Processo e destino | para onde quer chegar e o que está fazendo (engenharia de produto, IA, estudo) | seção de "roadmap" pessoal |
| Contato e links | LinkedIn, GitHub, e-mail | sem dados sensíveis |

## Telas / fluxos principais
1. Entrada → leitura da abertura e da assinatura animada.
2. Rolagem pela carreira e pelos trabalhos.
3. Clique no LinkedIn/GitHub/contato.
4. Troca de idioma PT/EN.

## Stack (**decidido em 2026-12-16: Astro**; ver vault [[Arquitetura do Novo Site]])
- Decisão: **Astro + Lenis + GSAP**; WebGL (OGL) só em 1 momento. Código em `frontend/`. As linhas abaixo são o rascunho anterior (Angular), mantidas como histórico.
- Front: **Angular** (coerente com a headline e com o que o Rian domina; SSR/prerender para SEO) + **GSAP e/ou Motion** para animação. Alternativas: Next.js ou Astro se o SEO/animação pedirem.
- Back: nenhum no MVP (site estático). Contato por link/e-mail ou serviço de formulário.
- Banco: nenhum.
- Auth: nenhuma.
- Cloud: **Vercel** (já usada pelo domínio atual).
- Conteúdo em arquivos JSON/Markdown separados do código (`content/pt.json`, `content/en.json`).

## Integrações externas
- LinkedIn e GitHub (links), analytics opcional (a definir).

## Requisitos não funcionais
- Desempenho: Lighthouse ≥ 90 (performance, acessibilidade, SEO, boas práticas); animações a 60 fps.
- Acessibilidade: contraste AA, foco visível, `prefers-reduced-motion`.
- SEO: metadados, Open Graph, sitemap, idiomas (`hreflang`).
- Segurança/LGPD: sem dados pessoais sensíveis publicados; sem cookies de rastreamento sem aviso.
- Disponibilidade: a da Vercel.

## Restrições
- O Rian traz as referências visuais e os materiais; o ritmo dele é por partes.
- Máquina com pouca RAM (~7 GB): builds e testes devem ser leves.
- Sem push no Git e sem deploy sem ordem do Rian.

## Pendências do Rian
1. Referências visuais (sites de portfólio, com motivo).
2. Arquivo original da assinatura "RP" e da foto.
3. Quais 1 a 3 projetos/cases mostrar (Maze é certo).
4. Decisão: o site novo substitui o antigo no mesmo domínio e o repo antigo é arquivado?
5. Escolha da stack (Angular recomendado).
6. Link do GitHub.
