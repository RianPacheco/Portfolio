# CLAUDE.md — Estúdio de desenvolvimento do Rian

Responda sempre em português do Brasil, direto e conciso. Código, nomes de variáveis e commits em inglês só se o projeto já for assim; caso contrário, siga o padrão do projeto.

## Objetivo
Ambiente pronto para criar sistemas novos: o Rian entrega **identidade visual** + **arquitetura**, os agentes executam. Foco em front com **design complexo e animações precisas**, backend Java/Spring, banco SQL/Oracle, cloud.

## Fluxo (sempre nesta ordem)
1. **Intake** — ler `briefing/identidade-visual.md` e `briefing/arquitetura.md` do projeto. Se faltar campo essencial, perguntar em lote (até 4 perguntas, com recomendação).
2. **Plano** — `arquiteto` escreve `docs/plano.md` (módulos, contratos, ordem, riscos). Rian aprova antes de codar.
3. **Fundação** — `design-system` gera tokens e componentes base; `backend`/`dados` geram esqueleto, migrations e contratos de API em paralelo.
4. **Construção** — `frontend` + `motion` por tela; `backend` por módulo. Cada agente só edita a sua área (ver tabela).
5. **Revisão** — `qa-revisor` roda testes, a11y, performance e revisa o diff antes de qualquer commit.
6. **Entrega** — `cloud-devops` prepara Docker/CI/deploy.

## Agentes (`.claude/agents`) e donos de pasta
| Agente | Dono de | Não toca em |
|---|---|---|
| orquestrador | `docs/`, ordem do trabalho, delegação | código de feature |
| arquiteto | `docs/plano.md`, `docs/adr/` | código de feature |
| design-system | `frontend/src/styles`, `tokens/`, componentes base | backend |
| frontend | telas, rotas, estado, integração com API | tokens (pede ao design-system) |
| motion | `frontend/src/motion/`, timelines e microinterações | regras de negócio |
| backend | `backend/` (controllers, services, segurança) | migrations (pede ao dados) |
| dados | `db/` (migrations, modelagem, índices, seeds) | controllers |
| cloud-devops | `Dockerfile`, `compose`, `.github/workflows`, `infra/` | código de feature |
| qa-revisor | `tests/`, relatórios em `docs/qa/` | corrige só com autorização |

Disparar agentes **em paralelo** quando as áreas são independentes. Contrato de API (OpenAPI) e tokens de design são a fonte da verdade entre eles: mudou contrato → avisar quem consome.

## Skills (`.claude/skills`)
`identidade-visual-intake` · `arquitetura-intake` · `design-system-tokens` · `animacao-web` · `frontend-componentes` · `backend-spring` · `banco-dados` · `cloud-deploy` · `qa-revisao`.
Catálogo e candidatas externas no vault: `Brain/06_Skills/Ambiente Dev/`.

## Regras
- Novo sistema nasce em `projetos/<nome>` via `scripts/novo-projeto.ps1` (copia briefing + docs). Nunca dentro de `_studio` raiz.
- **Sem push no Git sem o Rian pedir.** Commits locais só quando pedido.
- Nada de segredos em código ou notas: `.env` fora do Git, nunca ler/gravar tokens, senhas, cofres.
- Skills externas só entram após revisão do SKILL.md e dos scripts (ver `Brain/06_Skills/Ambiente Dev/Skills externas candidatas`).
- Nada é apagado/movido sem aprovação; padrão = quarentena em `D:\_QUARENTENA_LIMPEZA`.
- Decisão durável → registrar em `docs/adr/` do projeto e, se for do ambiente, em `Brain/07_Memoria/Decisoes`.
- Animação: sempre respeitar `prefers-reduced-motion`, animar só `transform`/`opacity`, alvo 60 fps.
- **Botões do site (portfólio): todo botão novo usa `.glass`** (liquid glass: `frontend/src/styles/global.css` + filtro `#container-glass` em `Base.astro`). Vale para links com aparência de botão, CTAs, copiar/enviar, setas, dock. Nada de botão com borda/fundo próprios; só `all: unset` + `position: relative` + raio/tamanho (alvo de toque >= 44px) no componente.
- **Reveal de texto: uma propriedade, um dono.** Nunca anime `opacity`/`transform` do mesmo elemento em dois tweens (entrada e rolagem). Valores iniciais de tweens com ScrollTrigger vêm de `fromTo` com `immediateRender:false`, não do CSS. Regressão: `python -I frontend/tools/qa_texto_visivel.py`.
- **Animações bidirecionais e repetíveis (regra do Rian, 2026-12-18):** toda animação de entrada/revelação reverte ao rolar para cima e acontece de novo ao descer; nada fica fixo/uma-vez-só (sem `once: true`, sem classe `.in` que nunca sai). Use scrub ou `toggleActions: 'play reverse play reverse'`/`onLeaveBack`. O splash fica fora (só no carregamento). reduced-motion = estado final estático. Checar com `frontend/tools/qa_ida_volta.py` e `qa_texto_visivel.py`.
- **Sem linhas decorativas de divisão** (filetes/hairlines entre seções): separar com espaçamento e contraste.
- **Navegação pelo menu/âncoras longas** (>2 telas) salta direto (`jumpTo` em `main.ts`), sem rolar o trajeto.
