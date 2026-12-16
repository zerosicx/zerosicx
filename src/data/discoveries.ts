import { preference } from '../preference';

const items = ['computer', 'books', 'dresser', 'notes', 'clock', 'window', 'bed', 'tea', 'cat'];
export function discover(id: string) {
  const seen = new Set((preference('discoveries') || '').split(',').filter((s) => items.includes(s)));
  const fresh = items.includes(id) && !seen.has(id);
  if (fresh) {
    seen.add(id);
    preference('discoveries', [...seen].join(','));
  }
  return { complete: seen.size === items.length, reward: fresh && seen.size === items.length };
}
