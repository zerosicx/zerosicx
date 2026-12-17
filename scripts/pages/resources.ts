import { address, escapeHtml as esc, parseFrontmatter } from '../../src/data/articles';
import { art, cat, control, icon, pane, panel, ribbon, toolbar } from './kit';

const kinds = {
  tool: ['Tools', 'tool', 'AI skills, repos and useful blogs'],
  course: ['Courses', 'cap', 'Only ones I genuinely rate'],
  template: ['Templates', 'page', 'Things I made'],
  read: ['Good reads', 'mug', "Links to other people's writing"],
};
const tints: Record<string, string> = {
  cap: '#e6dcfb',
  film: '#d9ecfa',
  book: '#fcd9e3',
  tool: '#d9ecfa',
  page: '#fff0c2',
  list: '#fff0c2',
  mug: '#dcf2de',
  grid: '#fcd0dc',
};

export function parseResource(file: string, raw: string) {
  const { data } = parseFrontmatter(raw);
  function fail(key: string): never {
    throw new Error(`${file}: missing or invalid ${key}`);
  }
  function field(key: string, optional = false): string {
    const value = data[key];
    if (optional && value == null) return '';
    if (typeof value !== 'string' || !value.trim()) fail(key);
    return value.trim();
  }
  function url(key: string, optional = false, local = false) {
    const value = field(key, optional);
    if (!value) return '';
    if (local && /^\/downloads\/[a-z0-9]+(-[a-z0-9]+)*\.pdf$/.test(value)) return value;
    try {
      if (!/^https?:\/\//.test(value)) fail(key);
      address(value);
    } catch {
      fail(key);
    }
    return value;
  }
  const kind = field('kind') as keyof typeof kinds;
  if (!Object.prototype.hasOwnProperty.call(kinds, kind)) fail('kind');
  const symbol = field('icon', true) || kinds[kind][1];
  if (!Object.prototype.hasOwnProperty.call(tints, symbol)) fail('icon');
  const day = field('date');
  if (
    !/^\d{4}-\d\d-\d\d$/.test(day) ||
    !Number.isFinite(Date.parse(day)) ||
    new Date(day).toISOString().slice(0, 10) !== day
  )
    fail('date');
  const slug = file.replace(/\.md$/, '');
  if (!/^[a-z0-9]+(-[a-z0-9]+)*$/.test(slug) || slug === 'collections') fail('filename');
  const collection = field('collection', true);
  const key = collection
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '');
  if (collection && !key) fail('collection');
  return {
    slug,
    kind,
    symbol,
    day,
    collection,
    key,
    title: field('title'),
    maker: field('maker', kind === 'template') || 'Hannah',
    note: field('note', true),
    link: url('link', false, true),
    summary: field('summary'),
    source: url('source post link', true),
    time: field('time'),
    cost: field('cost'),
    reward: field('what you get'),
    catch: field('catch'),
  };
}
export type Resource = ReturnType<typeof parseResource>;
/** A file hosted with the site, from public/downloads/. */
export const isDownload = (r: Resource) => r.link.startsWith('/downloads/');
export const resourcePath = (r: Resource) => '/resources/' + r.slug + '/';
export const collectionPath = (r: Resource) => '/resources/collections/' + r.key + '/';

function detail(r: Resource) {
  const facts = { Time: r.time, Cost: r.cost, 'You get': r.reward, Catch: r.catch };
  const copy = `<div class="details">
    <header><span class="ink m"><span class="m" style="background:${tints[r.symbol]}">${icon(r.symbol, 64)}</span></span>
    <div>${esc(r.maker)}<h2 id="title-${r.slug}">${esc(r.title)}</h2></div></header>
    ${r.note ? `<aside class="personal"><img width="70" height="76" alt="Hannah" src="/assets/sprites/sakura/host-portrait.png"><div class="ink m"><p class="m">${esc(r.note)}</p></div></aside>` : ''}
    <dl>${Object.entries(facts)
      .map(([k, v]) => `<div><dt>${k}</dt><dd>${esc(v)}</dd></div>`)
      .join('')}</dl>
    ${
      isDownload(r)
        ? control('Download the PDF', 'mint', r.link, 'target="_blank" rel="noopener"')
        : control(r.kind === 'course' ? 'Go to the course' : 'Open it', 'mint', r.link)
    }
    ${r.source ? `<a href="${address(r.source)}">See the post it came from</a>` : ''}
  </div>`;
  return pane(kinds[r.kind][0], copy, true);
}

export function resources(items: Resource[], current?: Resource, collection = '', suffix = '') {
  const first = current ?? items[0];
  const tabs = [
    ['', 'Everything', 'grid', ''],
    ...Object.entries(kinds)
      .filter(([k]) => items.some((r) => r.kind === k))
      .map(([k, v]) => [k, ...v]),
  ];
  const singleKind = tabs.length === 2;
  const latest = items.find((r) => r.collection);
  const count = items.filter((r) => r.key === latest?.key).length;
  const banner = latest
    ? `<a class="mail" href="${collection ? '/resources/' : collectionPath(latest)}${suffix}">
    <span class="ink m"><span class="m">${icon('mail')}<span>${collection ? 'View all resources' : 'From my latest post'}<strong>${esc(latest.collection)}</strong></span>
    <b>${count} thing${count === 1 ? '' : 's'} inside</b></span></span></a>`
    : '';
  const slots = items
    .map(
      (
        r,
      ) => `<a class="slot" data-kind="${r.kind}" href="${resourcePath(r)}${suffix}" aria-current="${r === first}" aria-label="${esc(r.title)} by ${esc(r.maker)}" style="--tint:${tints[r.symbol]}">
    <span class="ink m"><span class="m">${icon(r.symbol, 80)}</span></span>
    <span class="caption">${esc(r.title)}<small>${esc(r.maker)}</small></span><img class="point" width="48" height="48" src="${art}cursor.png" alt="">
  </a>`,
    )
    .join('');
  const grid = `<section>${banner}<h2 class="kind">${singleKind ? tabs[1][1] : 'Everything'}</h2><p class="hint">${singleKind ? esc(tabs[1][3]) : ''}</p><span class="sr-only" role="status"></span>
    <div class="inventory" role="group" aria-label="Resources">${slots}${Array.from({ length: 8 }, (_, i) => `<span class="hollow m" aria-hidden="true" ${items.length + i >= 8 ? 'hidden' : ''}></span>`).join('')}</div></section>
    <div class="inspector">${items.map((r) => `<section class="detail lift" ${r === first ? '' : 'hidden'}>${detail(r)}</section>`).join('')}</div>`;
  const filters =
    tabs.length > 2
      ? `<div class="tabs" role="group" aria-label="Kinds of resource" hidden>
      ${tabs.map(([k, label, id, hint]) => `<button type="button" class="tab" aria-label="${label}" title="${label}" data-kind="${k}" data-hint="${esc(hint)}" aria-pressed="${!k}" style="--tint:${tints[id]}"><span class="ink m"><span class="m">${icon(id)}</span></span></button>`).join('')}
    </div>`
      : '';
  return `<div class="desk${singleKind ? ' single' : ''}" ${current ? 'data-shared' : ''} ${items.length === 1 ? 'data-solo' : ''}>${toolbar}${ribbon('Resources')}${cat}
    <div class="bag">${filters}${panel(first ? grid : '<p>No resources yet.</p>', 'bag-body lift')}</div>
    <dialog aria-label="Resource details"></dialog></div>`;
}
