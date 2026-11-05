const MIME_TYPES_BY_EXTENSION: Record<string, string> = {
  pdf: 'application/pdf',
  png: 'image/png',
  jpg: 'image/jpeg',
  jpeg: 'image/jpeg',
  gif: 'image/gif',
  webp: 'image/webp',
  txt: 'text/plain',
  md: 'text/markdown',
  markdown: 'text/markdown',
  csv: 'text/csv',
  docx: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
  mp4: 'video/mp4',
  webm: 'video/webm',
  mp3: 'audio/mpeg',
  wav: 'audio/wav',
}

function normalizeMimeType(type?: string | null) {
  return type?.split(';')[0].trim().toLowerCase() || ''
}

/** Storage may return a generic binary type for files uploaded with a UUID as their name. */
export function resolveFileMimeType(name: string, ...types: (string | null | undefined)[]) {
  const specificType = types
    .map(normalizeMimeType)
    .find((type) => type && type !== 'application/octet-stream' && type !== 'binary/octet-stream')
  if (specificType) return specificType
  const extension = name.match(/\.([^./\\]+)$/)?.[1].toLowerCase()
  return (extension && MIME_TYPES_BY_EXTENSION[extension]) || ''
}

/** Keep original filenames; supply an extension for title-only download names when known. */
export function withFileExtension(name: string, mimeType?: string | null) {
  if (/\.[^./\\]+$/.test(name)) return name
  const type = normalizeMimeType(mimeType)
  const extension = Object.keys(MIME_TYPES_BY_EXTENSION).find(
    (key) => MIME_TYPES_BY_EXTENSION[key] === type,
  )
  return extension ? `${name}.${extension}` : name
}
