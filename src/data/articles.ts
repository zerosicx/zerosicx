import { parse as parseYaml } from 'yaml';
import { marked } from 'marked';

export function parseFrontmatter(raw: string): { data: Record<string, unknown>; content: string } {
  const match = raw.match(/^---\r?\n([\s\S]*?)\r?\n---\r?\n([\s\S]*)$/);
  if (!match) return { data: {}, content: raw };
  return { data: parseYaml(match[1]) ?? {}, content: match[2] };
}

// ── Types ─────────────────────────────────────────────────────────────────────

export interface Article {
  slug: string;
  title: string;
  date: Date;
  tags: string[];
  references: { title: string; url: string }[];
  body: string;
}

export function escapeHtml(value: string) {
  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

export function address(url: string) {
  if (
    !url ||
    /[\u0000-\u001f\\]/.test(url) ||
    !['http:', 'https:', 'mailto:'].includes(new URL(url, 'https://localhost/').protocol)
  ) {
    throw new Error('Unsafe content link');
  }
  return escapeHtml(url);
}

const renderer = new marked.Renderer();
renderer.html = escapeHtml;
renderer.heading = (text, level) => {
  const depth = Math.max(2, level);
  return `<h${depth}>${text}</h${depth}>`;
};
renderer.link = (url, title, text) =>
  `<a href="${address(url)}"${title ? ` title="${escapeHtml(title)}"` : ''}>${text}</a>`;
renderer.image = (url, _, alt) => `<img src="${address(url)}" alt="${escapeHtml(alt)}">`;

export async function renderMarkdown(content: string) {
  return marked(content, { breaks: true, renderer });
}

export async function parseArticle(path: string, raw: string): Promise<Article> {
  const { data, content } = parseFrontmatter(raw);
  const date = new Date(data.date as string);
  if (typeof data.title !== 'string') throw new Error(`${path}: title is missing or needs quotes`);
  if (!data.date || Number.isNaN(+date)) throw new Error(`${path}: date is missing or not a date`);
  return {
    slug: path.replace(/.*\//, '').replace(/\.md$/, ''),
    title: data.title,
    date,
    tags: (data.tags as string[]) ?? [],
    references: (data.references as { title: string; url: string }[]) ?? [],
    body: await renderMarkdown(content),
  };
}

/** The first tag picks a post's flower. */
export function flowerOf(tags: string[]) {
  return ['learning', 'projects'].find((name) => name === tags[0]) ?? 'thoughts';
}

export function newestFirst(a: Article, b: Article) {
  return b.date.getTime() - a.date.getTime() || a.slug.localeCompare(b.slug);
}
