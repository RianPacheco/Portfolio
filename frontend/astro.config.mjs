import { defineConfig } from 'astro/config';

// Site estático (sem servidor). Domínio de produção planejado: devrianpacheco.vercel.app
export default defineConfig({
  site: 'https://devrianpacheco.vercel.app',
  redirects: { '/': '/pt/' },
  devToolbar: { enabled: false },
});
