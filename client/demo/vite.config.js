// Opt-in static build. The regular production and test configurations do not import this file.
import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import { fileURLToPath } from 'node:url';
import { readFileSync } from 'node:fs';
const here = (path) => fileURLToPath(new URL(path, import.meta.url));
const server = here('../../server/');
export default defineConfig({
  base: './',
  plugins: [
    react(),
    {
      name: 'local-planner',
      enforce: 'pre',
      resolveId(id, importer) {
        if (/^(node:)?crypto$/.test(id) && importer?.startsWith(server)) return here('./crypto.js');
        if (id === 'zod') return here('./node_modules/zod/index.js');
        if (
          /\/services\/api\.js$/.test(id) ||
          (id === './api.js' && importer?.endsWith('/src/services/index.js'))
        )
          return here('./api.js');
      },
      load(id) {
        if (!id.startsWith(server + 'models/')) return;
        const name = id.split('/').pop().replace('.js', '');
        if (
          !/^(Subject|Task|Assignment|Exam|Topic|Schedule|Note|StudySession|UserPreference)$/.test(
            name
          )
        )
          throw new Error('Unexpected model in sample build');
        const enums = readFileSync(id, 'utf8').match(/^const [A-Z_]+ = \[.*\];$/gm) ?? [];
        return [
          'import { model } from ' + JSON.stringify(here('./store.js')),
          ...enums.map((line) => 'export ' + line),
          'export default model(' + JSON.stringify(name) + ');',
        ].join('\n');
      },
      transformIndexHtml: {
        order: 'pre',
        handler(html) {
          return html.replace(/<link rel="preconnect"[\s\S]*?<\/head>/, '</head>').replace(
            '<title>StudySync — Plan Smarter. Study Better.</title>',
            `<title>StudySync · Interactive planner demo</title>
              <meta name="referrer" content="no-referrer">
              <meta http-equiv="Content-Security-Policy" content="default-src 'none'; script-src 'self'; style-src 'self' 'unsafe-inline'; img-src 'self' data:; font-src 'self'; connect-src 'self'; base-uri 'none'; form-action 'none'">`
          );
        },
      },
    },
  ],
  build: { outDir: 'dist-demo', emptyOutDir: true, target: 'es2022' },
});
