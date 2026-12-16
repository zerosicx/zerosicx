import { parseArticle, renderMarkdown, parseFrontmatter, newestFirst, type Article } from './articles';
export type { Article } from './articles';

export interface Project {
  slug: string;
  title: string;
  description: string;
  dateStart: string;
  dateEnd: string;
  tags: string[];
  status: 'active' | 'completed' | 'archived';
  featured: boolean;
  body: string;
}

// ── File globs (resolved at build time by Vite) ───────────────────────────────

const articleFiles = import.meta.glob<string>('/content/articles/*.md', {
  query: '?raw',
  import: 'default',
});

const projectFiles = import.meta.glob<string>('/content/projects/*.md', {
  query: '?raw',
  import: 'default',
});

// ── Loaders ───────────────────────────────────────────────────────────────────

export async function loadArticles(): Promise<Article[]> {
  const results = await Promise.all(
    Object.entries(articleFiles).map(async ([path, loader]) => {
      return parseArticle(path, await loader());
    }),
  );
  // Newest first
  return results.sort(newestFirst);
}

export async function loadProjects(): Promise<Project[]> {
  const results = await Promise.all(
    Object.entries(projectFiles).map(async ([path, loader]) => {
      const raw = (await loader()) as string;
      const { data, content } = parseFrontmatter(raw);
      return {
        slug: path.replace(/.*\//, '').replace('.md', ''),
        title: (data.title as string) ?? 'Untitled',
        description: (data.description as string) ?? '',
        dateStart: (data.date_start as string) ?? '',
        dateEnd: (data.date_end as string) ?? '',
        tags: (data.tags as string[]) ?? [],
        status: (data.status as Project['status']) ?? 'completed',
        featured: (data.featured as boolean) ?? false,
        body: await renderMarkdown(content),
      } as Project;
    }),
  );
  // Featured first, then by date_start descending
  return results.sort((a, b) => {
    if (a.featured && !b.featured) return -1;
    if (!a.featured && b.featured) return 1;
    return b.dateStart.localeCompare(a.dateStart);
  });
}

export function readingMatch(text: string) {
  const books = import.meta.glob<string>('/content/resources/*.md', {
    query: '?raw',
    import: 'default',
    eager: true,
  });
  for (const [file, raw] of Object.entries(books)) {
    const { data } = parseFrontmatter(raw);
    if (data.kind === 'read' && text.toLowerCase().includes(String(data.title).toLowerCase())) {
      return { title: String(data.title), url: '/resources/' + file.split('/').pop()!.slice(0, -3) + '/' };
    }
  }
}
