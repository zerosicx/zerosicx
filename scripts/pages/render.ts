import { address, escapeHtml as esc, type Article } from '../../src/data/articles';

import { clearing, lawnHeight } from '../../src/pages/meadow';
import { settings, cat, control, ribbon, panel, plate, toolbar } from './kit';
const scenes = {
  garden: [480, 270, 'Hannah writing under a lantern-lit cherry tree at dusk, her cat asleep beside her'],
  path: [270, 480, 'Yuumi the cat walking along the path'],
  branch: [256, 144, ''],
} as const;

function scene(name: keyof typeof scenes) {
  const [w, h, alt] = scenes[name];
  return `<div class="scene ${name}" data-scene="${name}"><img src="/assets/pages/${name}.png" width="${w}" height="${h}" alt="${alt}">${name === 'path' || name === 'garden' ? '<button class="pet-area" type="button" aria-label="Pet Yuumi"></button>' : ''}</div>`;
}

function flower(article: Article) {
  const topic = article.tags[0];
  const name = ['learning', 'projects', 'thoughts'].includes(topic) ? topic : 'thoughts';
  return `<span class="scene flower" data-scene="flower"><img width="22" height="32" alt="${esc(topic ?? '')}" src="/assets/pages/${name}.png"></span>`;
}

const date = new Intl.DateTimeFormat('en-AU', { dateStyle: 'long', timeZone: 'UTC' });
function stamp(article: Article) {
  return `<time datetime="${article.date.toISOString().slice(0, 10)}">${date.format(article.date)}</time>`;
}

export function postPath(article: Article) {
  return '/garden/' + encodeURIComponent(article.slug) + '/';
}

function letter(a: Article, i: number, suffix: string, count: number) {
  const topic = a.tags[0] || 'thoughts';
  const flower = topic === 'projects' || topic === 'learning' ? topic : 'thoughts';
  const color = flower === 'learning' ? 'blossom' : flower === 'projects' ? 'lilac' : 'butter';
  const { x, y } = clearing(i, count);
  return `<li style="--x:${x}px;--y:${y}px" data-tags="${esc(JSON.stringify(a.tags))}">
    <a class="letter ${color}" id="letter-${esc(a.slug)}" href="${address(postPath(a) + suffix)}">
      <span class="packet"><span class="note ink m" aria-hidden="true"><span class="m">Open the letter</span></span>
      <span class="flap" aria-hidden="true"></span><span class="env m ink"><span class="m envin">
      <span class="t2"><strong>${esc(a.title)}</strong>${stamp(a)}</span>
      <span class="stamp" aria-hidden="true"><span class="pixel bloom" style="background-image:url(/assets/pages/grow_${flower}.png)"></span></span>
      <span class="topic s">${esc(topic)}</span><span class="seal" aria-hidden="true"></span>
      </span></span></span>
    </a></li>`;
}

export function garden(articles: Article[], topic: string, suffix: string) {
  const topics = [...new Set(articles.flatMap((a) => a.tags))].sort();
  const filters =
    articles.length < 10
      ? ''
      : `<div class="filters" hidden role="group" aria-label="Filter by topic" data-topic="${esc(topic)}">
    ${['', ...topics].map((t) => control(t ? esc(t[0].toUpperCase() + t.slice(1)) : 'All', 'cream', '', `data-filter="${esc(t)}" aria-pressed="false"`)).join('')}</div>`;
  return `<header class="dusk">${scene('garden')}${toolbar}${ribbon('The garden')}${control('Walk to the letters', 'butter', '#meadow')}</header>
    <div class="lane pixel"></div>${filters}
    <div class="grounds"><section id="meadow" class="meadow" style="--height:${lawnHeight(articles.length)}px">
    <div aria-hidden="true" class="lawn pixel"></div>
    <div class="flies" aria-hidden="true">${Array.from({ length: 12 }, (_, i) => `<i style="left:${[8, 92, 50, 30, 70, 12, 88, 46, 24, 80, 36, 62][i]}%;top:${6 + i * 8}%;animation-delay:-${i * 0.7}s"></i>`).join('')}</div>
    ${
      articles.length
        ? `<ol class="letters" aria-label="Posts, newest first">${articles.map((a, i) => letter(a, i, suffix, articles.length)).join('')}</ol>`
        : panel(
            `<h2>No letters yet</h2><p>My first post is on its way.</p>${control('Walk around my world', 'mint', '/')}`,
            'empty lift',
          )
    }
    <div class="trail">${cat}</div></section>
    <footer class="plaza pixel"><div class="more" hidden>${control('Show older letters', 'butter')}<span role="status"></span></div>
    <button class="wish" type="button"><i class="water pixel"></i>${plate('Make a wish')}<span class="sr-only" role="status"></span></button>
    ${control('Back to the top', 'mint', '#top')}</footer></div>`;
}

export function post(article: Article, next: Article | undefined, suffix: string) {
  const topic = ['projects', 'learning'].includes(article.tags[0]) ? article.tags[0] : 'thoughts';
  return `<div class="bough">${scene('branch')}</div>
    <div class="toolbar">${control('Back to the garden', 'cream', '/garden/' + suffix)}${settings}</div>
    <div class="reading ink l"><div class="l">
    <div class="reading-flower pixel" aria-hidden="true" style="background-image:url(/assets/pages/grow_${topic}.png)"></div>
    <h1>${esc(article.title)}</h1>${stamp(article)}
    <article>${article.body}</article>
    ${article.references.map((r) => `<a class="reference" href="${address(r.url)}">${esc(r.title)}</a>`).join('')}
    ${
      next
        ? `<a class="next" href="${address(postPath(next) + suffix)}">${flower(next)}
      <span><span class="gold">Next flower in the garden</span><strong>${esc(next.title)}</strong></span></a>`
        : `<section class="oldest"><h2>This was the first flower</h2>${control('See the whole garden', 'mint', '/garden/')}</section>`
    }
    </div></div>${scene('garden')}`;
}

export const lost = `<header>${ribbon("This path doesn't go anywhere")}
  <p>The page may have moved, or the link has a typo.</p></header>${scene('path')}
  <nav>${control('Back to the village', 'blossom', '/village/')}
    ${control('See the garden', 'cream', '/garden/')}${settings}</nav>`;
