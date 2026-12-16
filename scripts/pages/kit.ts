import { buttonFace } from '../../src/button';
import { address, escapeHtml as esc } from '../../src/data/articles';

export const art = '/assets/pages/';
export const icon = (id: string, size = 48) =>
  `<img src="${art}i_${id}.png" alt="" width="${size}" height="${size}">`;
export function control(label: string, color = 'cream', href = '', attrs = '') {
  const tag = href ? 'a' : 'button';
  return `<${tag} class="btn ${color}" ${href ? 'href="' + address(href) + '"' : 'type="button"'} ${attrs}>${buttonFace(label)}</${tag}>`;
}
export const music = control(
  `${icon('note', 24)}<span>Music off</span><i aria-hidden="true" class="eq">${'<b></b>'.repeat(5)}</i>`,
  'butter',
  '',
  'data-music aria-pressed="false"',
);
export const settings = `<div class="settings" hidden>${music}${control('<span>Ⅱ</span>', 'cream', '', 'data-motion aria-label="Pause motion" aria-pressed="false"')}</div>`;
export const back = control('Back to the village', 'cream', '/village/');
export const toolbar = `<div class="toolbar">${back}${settings}</div>`;
export const ribbon = (title: string) =>
  `<div class="ribbon lift"><span class="ink m"><h1 class="m">${esc(title)}</h1></span></div>`;
export const plate = (text: string) =>
  `<span class="plate lift"><span class="ink m"><span class="m">${esc(text)}</span></span></span>`;
export const cat = `<button class="yuumi" type="button" aria-label="Pet Yuumi"><span></span></button>`;
export const panel = (body: string, cls = '') => `<div class="ink l ${cls}"><div class="l">${body}</div></div>`;
export const pane = (title: string, content: string, close = false) =>
  panel(
    `<div class="bar">${esc(title)}${close ? '<button type="button" aria-label="Close">×</button>' : '<i aria-hidden="true"></i>'}</div>${content}`,
    'window',
  );
