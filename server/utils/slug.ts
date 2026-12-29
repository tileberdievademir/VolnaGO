const CYRILLIC_MAP: Record<string, string> = {
  а: 'a', б: 'b', в: 'v', г: 'g', д: 'd', е: 'e', ё: 'yo', ж: 'zh',
  з: 'z', и: 'i', й: 'y', к: 'k', л: 'l', м: 'm', н: 'n', о: 'o',
  п: 'p', р: 'r', с: 's', т: 't', у: 'u', ф: 'f', х: 'kh', ц: 'ts',
  ч: 'ch', ш: 'sh', щ: 'shch', ъ: '', ы: 'y', ь: '', э: 'e', ю: 'yu', я: 'ya',
  ө: 'o', ү: 'u', ң: 'n',
};

export function slugify(input: string): string {
  const lower = input.toLowerCase().trim();
  let transliterated = '';
  for (const ch of lower) {
    transliterated += CYRILLIC_MAP[ch] ?? ch;
  }
  const clean = transliterated
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 80);
  return clean || 'item';
}

export function uniqueSlug(input: string, suffix?: string): string {
  const base = slugify(input);
  const tail = suffix || Math.random().toString(36).slice(2, 7);
  return `${base}-${tail}`;
}
