/** Small choices kept in this browser. Returns null when storage is unavailable. */
export function preference(key: string, value?: string) {
  try {
    if (value !== undefined) localStorage.setItem('zerosicx_' + key, value);
    return localStorage.getItem('zerosicx_' + key);
  } catch {
    return null;
  }
}
