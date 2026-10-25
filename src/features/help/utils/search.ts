/** Accent-insensitive Vietnamese search; all words must match the translated document. */
export function matchesHelpSearch(text: string, keyword: string): boolean {
  const normalize = (value: string) =>
    value
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .replace(/đ/gi, 'd')
      .toLocaleLowerCase()
  const haystack = normalize(text)
  return normalize(keyword)
    .split(/\s+/)
    .filter(Boolean)
    .every((word) => haystack.includes(word))
}
