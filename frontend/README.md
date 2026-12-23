# Portfólio pessoal — frontend (Astro)
Mockup 2: splash (assinatura real, estilo Lando), header (tema, idioma com bandeiras, menu), hero (estilo Inácio), cursor dinâmico, rotas `/pt/` e `/en/`. Placeholders: retrato e acento.

```
cd frontend
npm install        # uma vez
npm run dev        # http://localhost:4321
npm run build      # gera dist/ (estático)
```
Estrutura: `src/pages` (rotas), `src/components` (seções), `src/layouts/Base.astro` (head/SEO), `src/styles/global.css` (tokens), `src/scripts/main.ts` (Lenis + GSAP: splash, intro do hero, scroll).
Pular a splash: botão "Pular" ou Enter/Esc. Com `prefers-reduced-motion` ou sem JS, a splash não aparece.
