import { Download, Eye, Loader2 } from 'lucide-react'
import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { useAppStore } from '../../../app/store'
import { DataTable } from '../../../common/components'
import type { AnomalyTestSetInfo, AnomalyTestSets, DataTableColumn } from '../../../common/types'
import { localizeSystemText } from '../../../common/utils/system-text'
import { anomalyModelApi } from '../api/anomaly-model.api'
import { formatBytes, saveBlob } from '../utils/files'
import { formatNumber, localeOf } from '../utils/format'

type Row = AnomalyTestSetInfo & { name: string }

interface TestSetsPanelProps {
  testSets: AnomalyTestSets | null
  isLoading: boolean
  onOpen: (set: string) => void
}

/** Bảng 4 tập test dùng để đo độ tin cậy, kèm nút xem từng phòng và tải file. */
export function TestSetsPanel({ testSets, isLoading, onOpen }: TestSetsPanelProps) {
  const { t, i18n } = useTranslation()
  const { notify } = useAppStore()
  const locale = localeOf(i18n.resolvedLanguage)
  const [downloading, setDownloading] = useState<string | null>(null)

  const rows: Row[] = Object.entries(testSets?.sets ?? {}).map(([name, info]) => ({
    ...info,
    name,
  }))

  const download = async (row: Row) => {
    setDownloading(row.name)
    try {
      saveBlob(await anomalyModelApi.downloadTestSet(row.name), row.file)
    } catch (error) {
      notify(
        error instanceof Error
          ? localizeSystemText(error.message, t)
          : t('anomalyModel.loadFailed'),
        'error',
      )
    } finally {
      setDownloading(null)
    }
  }

  const columns: DataTableColumn<Row>[] = [
    {
      key: 'index',
      header: t('anomalyModel.table.index'),
      dataColumn: 'index',
      align: 'center',
      render: (_row, index) => index + 1,
    },
    {
      key: 'name',
      header: t('anomalyModel.testSets.name'),
      minWidth: 280,
      mobileRole: 'title',
      render: (row) => (
        <span className="flex flex-col whitespace-normal">
          <span className="text-app font-semibold">
            {t(`anomalyModel.testSets.names.${row.name}`, { defaultValue: row.name })}
          </span>
          <span className="text-app-muted">
            {t(`anomalyModel.testSets.descriptions.${row.name}`, { defaultValue: '' })}
          </span>
        </span>
      ),
    },
    {
      key: 'usedIn',
      header: t('anomalyModel.testSets.usedIn'),
      minWidth: 170,
      render: (row) => (
        <span
          className={`${row.usedIn === 'INDEPENDENT' ? 'soft-success' : 'soft-primary'} status-badge`}
        >
          {t(`anomalyModel.testSets.usages.${row.usedIn}`)}
        </span>
      ),
    },
    {
      key: 'rooms',
      header: t('anomalyModel.testSets.rooms'),
      align: 'right',
      render: (row) => formatNumber(row.rooms, locale),
    },
    {
      key: 'hours',
      header: t('anomalyModel.testSets.hours'),
      align: 'right',
      render: (row) =>
        row.evaluatedHours !== row.hours
          ? t('anomalyModel.testSets.hoursEvaluated', {
              hours: formatNumber(row.hours, locale),
              evaluated: formatNumber(row.evaluatedHours, locale),
            })
          : formatNumber(row.hours, locale),
    },
    {
      key: 'events',
      header: t('anomalyModel.testSets.events'),
      align: 'right',
      render: (row) =>
        row.type === 'SCENARIOS'
          ? t('anomalyModel.testSets.eventsValue', {
              events: formatNumber(
                Object.values(row.eventsByKind).reduce((sum, value) => sum + value, 0),
                locale,
              ),
              hours: formatNumber(row.anomalousHours, locale),
            })
          : '—',
    },
    {
      key: 'seed',
      header: 'Seed',
      align: 'center',
      render: (row) => row.seed ?? '—',
    },
    {
      key: 'file',
      header: t('anomalyModel.testSets.file'),
      minWidth: 200,
      render: (row) => (
        <span className="flex flex-col">
          <code className="text-app break-all">{row.file}</code>
          <span className="text-app-muted">{formatBytes(row.sizeBytes, locale)}</span>
        </span>
      ),
    },
    {
      key: 'actions',
      header: t('anomalyModel.table.actions'),
      dataColumn: 'actions',
      align: 'center',
      render: (row) => (
        <span className="flex items-center justify-center gap-1">
          <button
            type="button"
            onClick={() => onOpen(row.name)}
            title={t('anomalyModel.testSets.open')}
            aria-label={t('anomalyModel.testSets.open')}
            className="text-primary hover:bg-surface-muted grid h-8 w-8 place-items-center rounded-full"
          >
            <Eye size={16} />
          </button>
          <button
            type="button"
            onClick={() => void download(row)}
            disabled={downloading === row.name}
            title={t('anomalyModel.testSets.download')}
            aria-label={t('anomalyModel.testSets.download')}
            className="text-primary hover:bg-surface-muted grid h-8 w-8 place-items-center rounded-full disabled:opacity-50"
          >
            {downloading === row.name ? (
              <Loader2 size={16} className="animate-spin" />
            ) : (
              <Download size={16} />
            )}
          </button>
        </span>
      ),
    },
  ]

  return (
    <div className="flex flex-col gap-2">
      <div className="border-app-border bg-surface overflow-hidden rounded-xl border">
        <DataTable
          rows={rows}
          columns={columns}
          getRowKey={(row) => row.name}
          isLoading={isLoading}
          emptyContent={t('anomalyModel.testSets.empty')}
          pagination={false}
          columnTools={false}
        />
      </div>
      <p className="text-app-muted px-2">{t('anomalyModel.testSets.hint')}</p>
    </div>
  )
}
