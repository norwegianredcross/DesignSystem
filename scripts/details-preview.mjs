import { createElement } from 'react';
import { renderToString } from 'react-dom/server';
import { createServer } from 'vite';
import { pathToFileURL } from 'node:url';

export async function startDetailsPreview(port = 0) {
  const server = await createServer({
    configFile: false,
    appType: 'custom',
    esbuild: { jsx: 'automatic' },
    server: { host: '127.0.0.1', port, strictPort: port !== 0 },
  });
  let markup = '';
  server.middlewares.use((request, response, next) => {
    if (!request.url?.startsWith('/baseline')) return next();
    const styles = request.url.includes('unstyled') ? '' : `
      <link rel="stylesheet" href="/src/styles.css">
      <link rel="stylesheet" href="/src/rk-theme.css">
      <link rel="stylesheet" href="/src/components/Details/details.css">
      <style>@font-face { font-family: 'Source Sans 3'; font-weight: 200 900; src: url('/fonts/source-sans-3-latin.woff2') format('woff2'); }
      body { margin: var(--ds-size-4); font-family: var(--ds-font-family); }
      main { max-width: 50rem; margin-inline: auto; }</style>`;
    response.setHeader('Content-Type', 'text/html; charset=utf-8');
    response.end(`<!doctype html><html lang="nb" data-color-scheme="light"><head>
      <meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">
      <title>Details – HTML baseline</title>${styles}</head><body>${markup}</body></html>`);
  });
  await server.listen();
  // Loaded after listen: the fixture imports details.css, which Vite's CSS plugin can only handle once the server runs
  const { DetailsFixture } = await server.ssrLoadModule('/tests/fixtures/details.tsx');
  markup = renderToString(createElement(DetailsFixture));
  return server;
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const server = await startDetailsPreview(6020);
  console.log(`${server.resolvedUrls.local[0]}baseline`);
}
