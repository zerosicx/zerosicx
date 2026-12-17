import { address, escapeHtml as esc } from '../../src/data/articles';
import { socials, type VillageLink } from './config';
import { art, cat, control, panel, plate, ribbon, settings } from './kit';

// Art bounds in the 480 × 270 street, followed by plate position and door centre.
const places = [
  [
    'garden',
    15,
    75,
    89,
    100,
    12,
    22.963,
    221,
    'mint',
    'My garden. Every post I write is a letter in the grass.',
    'Go to the garden',
  ],
  [
    'world',
    127,
    59,
    154,
    101,
    34.86,
    19.259,
    612,
    'blossom',
    'My actual house. You can walk around inside.',
    'Come in',
  ],
  [
    'resources',
    286,
    67,
    79,
    108,
    67.85,
    20.247,
    976,
    'butter',
    'Things I share on Instagram.',
    'Have a look',
  ],
  [
    'github',
    378,
    81,
    94,
    94,
    88.68,
    25.185,
    1315,
    'lilac',
    'The workshop. All my code lives here.',
    'Open GitHub',
  ],
] as const;

export function village(menu: VillageLink[], plain: boolean) {
  const links = places.map(([id, x, y, w, h, px, py, door, tint, line, cta]) => {
    const link = menu.find((l) => l.building === id)!;
    const bell = id === 'resources' ? '<span class="bell" aria-hidden="true"></span>' : '';
    return `<a class="hit ${tint}${id === 'world' ? ' selected' : ''}" data-id="${id}" href="${address(link.url)}"
      data-door="${door}" data-line="${esc(line)}" data-go="${cta}" data-name="${esc(link.title)}"
      style="--x:${x / 4.8}%;--y:${y / 2.7}%;--w:${w / 4.8}%;--h:${h / 2.7}%;--plate:${((px * 4.8 - x) / w) * 100}%;--py:${py}%;--sx: ${(x * 920) / 480}px;--sy:${(y * 518) / 270}px;--sw:${(w * 920) / 480}px;--sh:${(h * 518) / 270}px;--sheet:url(${art}hs_${id}.png)">
      <span class="house pixel" aria-hidden="true">${bell}</span>
      <span class="target">${plate(link.title)}</span>
      <span class="row ink m"><span class="m"><i class="pixel">${bell}</i><span><strong>${id === 'world' ? 'Walk around my world' : esc(link.title)}</strong>${esc(link.description)}</span></span></span>
    </a>`;
  });
  const extra = menu
    .filter((l) => !l.building)
    .map((l) => control(esc(l.title) + ' · ' + esc(l.description), 'cream', l.url));
  const social = Object.entries(socials)
    .filter(([, url]) => url)
    .map(([title, url]) => control(title, 'blossom', url));
  return `<div class="stage${plain ? ' plain' : ''}">
    <div class="clouds par drifts" aria-hidden="true">${[
      [1, 252, 78],
      [3, 330, 90],
      [2, 168, 54],
    ]
      .map(([i, w, h]) => `<img width="${w}" height="${h}" src="${art}cloud${i}.png" alt="">`)
      .join('')}</div>
    <div class="panorama">
      <div class="par far pixel"></div><div class="par near pixel"></div>
      <div class="par road">
        <img width="480" height="270" class="street-art" alt="A bookshop, cottage, schoolhouse and workshop on a cobbled street" src="${art}village_cut.png">
        <nav class="buildings" aria-label="Village">${links.join('')}</nav>
        <div class="life" aria-hidden="true"><i class="smoke"></i><i class="light"></i></div>
        <div class="hannah" aria-hidden="true"><span class="girl pixel still"></span></div>${cat}
      </div>
      <div aria-hidden="true" class="par fore pixel"></div>
    </div>
    <div aria-hidden="true" class="breeze drifts">${[13, 17, 12, 19, 15, 23, 18, 21, 14].map((n, i) => `<i style="left:${[12, 31, 48, 55, 77, 81, 93, 33, 51][i]}%;background-position-x:-${(i % 4) * 15}px;animation:fall ${n}s -${i * 2.3}s steps(${n * 8}) infinite"></i>`).join('')}<b></b></div>
    <header><div>${ribbon("Hi, I'm Hannah")}<p>I'm an engineer who makes small, cosy things.</p></div><div class="tools">${social.join('')}${settings}</div></header>
    ${panel(`<div aria-live="polite" aria-atomic="true"><strong>My world</strong><p>${places[1][9]}</p></div>${control('Come in', 'mint', '/world/')}`, 'speech lift')}
    </div>${extra.length ? `<nav class="extras">${extra.join('')}</nav>` : ''}`;
}
