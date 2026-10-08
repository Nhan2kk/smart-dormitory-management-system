export { saveBlob } from '../../../common/utils/file-download'

export function formatBytes(bytes: number, locale: string) {
  const megabytes = bytes / (1024 * 1024)
  return megabytes >= 1
    ? `${new Intl.NumberFormat(locale, { maximumFractionDigits: 1 }).format(megabytes)} MB`
    : `${new Intl.NumberFormat(locale, { maximumFractionDigits: 0 }).format(bytes / 1024)} KB`
}
