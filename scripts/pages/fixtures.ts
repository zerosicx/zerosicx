import type { Article } from '../../src/data/articles';
import { links, type VillageLink } from './config';

export function preview(query: URLSearchParams, real: Article[]) {
  const count = Number(query.get('posts') ?? real.length);
  const articles = real.slice(0, count);
  for (let n = articles.length + 1; n <= Math.min(count, 100); n++) {
    articles.unshift({
      slug: 'sample-' + n,
      title: 'Sample post ' + n + (n % 4 ? '' : ' with a long title that runs onto a second line'),
      date: new Date(Date.UTC(2026, 2, 29 + 21 * (n - 2))),
      body: '<p>[YOUR FIRST LINE]</p><p>[YOUR POST]</p>',
      tags: [['learning', 'thoughts', 'projects'][n % 3]],
      references: [],
    });
  }
  const menu: VillageLink[] = links.slice();
  const view = query.get('view');
  if (view === 'extra') {
    for (const n of [1, 2, 3])
      menu.push({ title: '[LINK ' + n + ']', description: '[One line about it]', url: '#top' });
  }
  return { articles, menu, plain: view === 'noart' || view === 'plain', topic: query.get('topic') ?? '' };
}

import type { Resource } from './resources';
export function previewResources(real: Resource[], query: URLSearchParams) {
  const count = Math.min(100, Math.max(0, Number(query.get('resources') ?? real.length)));
  const result = real.slice(0, count);
  while (result.length < count && real.length) {
    const n = result.length;
    const i = n % 3;
    result.push({
      ...real[0],
      slug: 'sample-' + n,
      title: 'Sample resource ' + n,
      note: '',
      collection: '',
      key: '',
      kind: (['tool', 'template', 'read'] as const)[i],
      symbol: ['tool', 'page', 'mug'][i],
    });
  }
  return result;
}
