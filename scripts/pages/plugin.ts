import { back, settings, control } from './kit';
const styles = [
  'src/pages/pages.css',
  'src/kit.css',
  'src/pages/village.css',
  'src/pages/resources.css',
  'src/pages/garden.css',
];
import { existsSync } from 'node:fs';
import { readdir, readFile } from 'node:fs/promises';
import type { Plugin } from 'vite';
import { parseArticle, newestFirst, escapeHtml as esc } from '../../src/data/articles';
import { links } from './config';
import { preview, previewResources } from './fixtures';
import { resources, parseResource, collectionPath, resourcePath, isDownload } from './resources';
import { village } from './village';
import { garden, post, postPath, lost } from './render';

async function pages(script: string, css: string, query?: URLSearchParams) {
  const files = (await readdir('content/articles')).filter((file) => file.endsWith('.md'));
  const real = (
    await Promise.all(
      files.map(async (file) => parseArticle(file, await readFile('content/articles/' + file, 'utf8'))),
    )
  ).sort(newestFirst);
  const { articles, menu, plain, topic } = query
    ? preview(query, real)
    : { articles: real, menu: links, plain: false, topic: '' };
  const suffix = query?.has('posts') ? '?posts=' + articles.length : '';
  const output = new Map<string, string>();
  function page(path: string, layout: string, title: string, description: string, art: string, body: string) {
    output.set(
      path,
      `<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  ${layout === 'redirect' ? '<meta http-equiv="refresh" content="0; url=/resources/">' : ''}
  <title>${esc(title)} · zerosicx</title>
  <meta name="description" content="${esc(description)}">
  <meta property="og:title" content="${esc(title)} · zerosicx">
  <meta property="og:type" content="${layout === 'post' ? 'article' : 'website'}">
  <meta property="og:description" content="${esc(description)}">
  <meta property="og:image" content="/assets/pages/${art}.png">
  <style>@media(prefers-reduced-motion:no-preference){@view-transition{navigation:auto}}</style>
  <link rel="icon" href="/assets/pages/yuumi.png">
  <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
  <link href="https://fonts.googleapis.com/css2?family=Hanken+Grotesk:wght@400;500;600;700&amp;family=Newsreader:opsz,wght@6..72,400&amp;family=Pixelify+Sans:wght@600&amp;display=swap" rel="stylesheet">
  ${(query ? styles.map((s) => '/' + s) : [css]).map((url) => `<link rel="stylesheet" href="${url}">`).join('\n  ')}
  <script type="module" src="${script}"></script>
</head>
<body class="${layout}"><main id="top">${body}</main></body>
</html>`,
    );
  }
  page(
    '/',
    'street',
    "Hi, I'm Hannah",
    "I'm an engineer who makes small, cosy things.",
    'village',
    village(menu, plain),
  );
  page(
    '/garden/',
    'blog',
    'The garden',
    'Every post I write is a letter in the grass. Notes on what I build and learn.',
    'garden',
    garden(articles, topic, suffix),
  );
  for (const [i, article] of articles.entries()) {
    const description = article.body
      .split('</p>')[0]
      .replace(/<[^>]+>/g, '')
      .replace(/&#39;/g, "'")
      .replace(/&amp;/g, '&')
      .slice(0, 180);
    page(
      postPath(article),
      'post',
      article.title,
      description || article.title,
      'garden',
      post(article, articles[i + 1], suffix),
    );
  }
  const names = (await readdir('content/resources')).filter((file) => file.endsWith('.md'));
  const catalog = await Promise.all(
    names.map(async (file) => {
      const item = parseResource(file, await readFile('content/resources/' + file, 'utf8'));
      if (isDownload(item) && !existsSync('public' + item.link))
        throw new Error(`content/resources/${file}: link ${item.link} needs a file at public${item.link}`);
      return item;
    }),
  );
  catalog.sort((a, b) => b.day.localeCompare(a.day) || a.title.localeCompare(b.title));
  const items = query ? previewResources(catalog, query) : catalog;
  const params = query?.has('resources') ? '?resources=' + items.length : '';
  const intro = 'Courses, tools, templates and good reads I share on Instagram.';
  page('/resources/', 'resources', 'Resources', intro, 'village', resources(items, undefined, '', params));
  for (const item of items) {
    page(
      resourcePath(item),
      'resources',
      item.title,
      item.summary,
      'village',
      resources(items, item, '', params),
    );
    if (item.key && !output.has(collectionPath(item))) {
      const group = items.filter((r) => r.key === item.key);
      page(
        collectionPath(item),
        'resources',
        item.collection,
        group.map((r) => r.title).join(', '),
        'village',
        resources(group, undefined, item.key, params),
      );
    }
  }
  page(
    '/courses/',
    'redirect',
    'Resources',
    intro,
    'village',
    '<h1>Resources</h1><a href="/resources/">Go to Resources</a>' + settings,
  );
  page(
    '/404.html',
    'lost',
    "This path doesn't go anywhere",
    'The page may have moved, or the link has a typo.',
    'path',
    lost,
  );
  return output;
}

export function sitePages(): Plugin {
  return {
    name: 'village-pages',
    transformIndexHtml(html) {
      return html.replace(
        '<!-- world controls -->',
        back +
          '<div class="game-settings">' +
          control('Turn down the lights', 'lilac', '', 'hidden data-light') +
          settings +
          '</div>',
      );
    },
    configureServer(server) {
      server.middlewares.use(async (req, res, next) => {
        const url = new URL(req.url!, 'http://localhost');
        const path = url.pathname.replace(/index\.html$/, '').replace(/([^/])$/, '$1/');
        const route = url.pathname === '/404.html' ? url.pathname : path;
        if (!/^\/((resources|courses|garden)\/.*)?$/.test(route) && route !== '/404.html') return next();
        try {
          const html = await pages('/src/pages/main.ts', '/src/pages/pages.css', url.searchParams);
          res.statusCode = html.has(route) ? 200 : 404;
          res.setHeader('Content-Type', 'text/html; charset=utf-8');
          res.end(await server.transformIndexHtml(route, html.get(route) ?? html.get('/404.html')!));
        } catch (error) {
          next(error);
        }
      });
    },
    async generateBundle(_, bundle) {
      const entry = Object.values(bundle).find(
        (file) => file.type === 'chunk' && file.isEntry && file.name === 'pages',
      );
      if (!entry) this.error('Missing pages entry');
      const css = this.emitFile({
        type: 'asset',
        name: 'pages.css',
        source: (await Promise.all(styles.map((s) => readFile(s, 'utf8')))).join('\n'),
      });
      for (const [route, source] of await pages('/' + entry.fileName, '/' + this.getFileName(css))) {
        this.emitFile({
          type: 'asset',
          fileName: decodeURIComponent(route).replace(/\/$/, '/index.html').slice(1),
          source,
        });
      }
    },
  };
}
