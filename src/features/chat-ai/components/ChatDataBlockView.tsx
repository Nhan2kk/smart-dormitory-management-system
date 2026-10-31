import { Database } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import type { ChatAiDataBlock, ChatAiDataFormat } from '../../../common/types'

interface ChatDataBlockViewProps {
  block: ChatAiDataBlock
}

/** Số liệu lấy thẳng từ hệ thống (không qua AI) hiển thị dưới câu trả lời của trợ lý. */
export function ChatDataBlockView({ block }: ChatDataBlockViewProps) {
  const { t, i18n } = useTranslation()
  const locale = i18n.resolvedLanguage === 'en' ? 'en-US' : 'vi-VN'

  const formatValue = (value: string | number | null | undefined, format: ChatAiDataFormat) => {
    if (value === null || value === undefined || value === '') return '—'
    switch (format) {
      case 'money':
        return `${new Intl.NumberFormat(locale).format(Number(value))} đ`
      case 'number':
        return new Intl.NumberFormat(locale, { maximumFractionDigits: 2 }).format(Number(value))
      case 'percent':
        return `${new Intl.NumberFormat(locale, { maximumFractionDigits: 1 }).format(Number(value))}%`
      case 'date':
      case 'datetime': {
        const date = new Date(String(value))
        if (Number.isNaN(date.getTime())) return String(value)
        return new Intl.DateTimeFormat(locale, {
          dateStyle: 'short',
          ...(format === 'datetime' ? { timeStyle: 'short' } : {}),
        }).format(date)
      }
      case 'status': {
        const raw = String(value)
        return t(`chatAssistant.data.status.${raw.toLowerCase()}`, { defaultValue: raw })
      }
      default:
        return String(value)
    }
  }

  const label = (key: string) =>
    t(`chatDatabase.fields.${key}`, {
      defaultValue: t(`chatAssistant.data.fields.${key}`, { defaultValue: key }),
    })
  const generatedAt = new Intl.DateTimeFormat(locale, { timeStyle: 'short' }).format(
    new Date(block.generatedAt),
  )

  return (
    <div className="border-app-border bg-surface rounded-lg border p-2.5">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <p className="text-primary flex items-center gap-2 font-semibold">
          <Database size={15} />
          {t(block.titleKey, { defaultValue: block.titleKey })}
        </p>
        <span className="text-app-muted">
          {t('chatAssistant.data.generatedAt', { time: generatedAt })}
        </span>
      </div>

      {block.type === 'stats' ? (
        <dl className="mt-2 grid grid-cols-2 gap-2 sm:grid-cols-3">
          {block.stats.map((stat) => (
            <div key={stat.key} className="bg-surface-muted min-w-0 rounded-md px-2.5 py-2">
              <dt className="text-app-muted truncate">{label(stat.key)}</dt>
              <dd className="text-app mt-0.5 truncate font-semibold">
                {formatValue(stat.value, stat.format)}
              </dd>
            </div>
          ))}
        </dl>
      ) : block.rows.length === 0 ? (
        <p className="text-app-muted mt-2">{t('chatAssistant.data.empty')}</p>
      ) : (
        <div className="app-scrollbar mt-2 overflow-x-auto">
          <table className="w-full min-w-max border-collapse text-left">
            <thead>
              <tr className="border-app-border border-b">
                {block.columns.map((column) => (
                  <th key={column.key} className="text-app-muted px-2 py-1.5 font-medium">
                    {label(column.key)}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {block.rows.map((row, index) => (
                <tr key={index} className="border-app-border border-b last:border-b-0">
                  {block.columns.map((column) => (
                    <td
                      key={column.key}
                      className={`text-app px-2 py-1.5 ${column.format === 'money' || column.format === 'number' || column.format === 'percent' ? 'text-right' : ''}`}
                    >
                      {formatValue(row[column.key], column.format)}
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
          {block.totalRows > block.rows.length && (
            <p className="text-app-muted mt-1.5">
              {t('chatAssistant.data.moreRows', {
                shown: block.rows.length,
                total: block.totalRows,
              })}
            </p>
          )}
        </div>
      )}
    </div>
  )
}
