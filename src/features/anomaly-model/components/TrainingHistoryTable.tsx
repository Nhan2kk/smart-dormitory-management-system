import { Eye } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import { DataTable, createActionsColumn } from '../../../common/components'
import type { AnomalyRetrainJob, DataTableColumn } from '../../../common/types'
import {
  formatDateTime,
  formatDuration,
  formatNumber,
  formatPercent,
  localeOf,
} from '../utils/format'
import { JOB_TONES } from '../utils/job-tones'

interface TrainingHistoryTableProps {
  jobs: AnomalyRetrainJob[]
  isLoading: boolean
  activeVersion: string | null
  onView: (job: AnomalyRetrainJob) => void
}

/** Lịch sử mọi lượt train: kết quả, độ chính xác, dữ liệu và thời gian chạy. */
export function TrainingHistoryTable({
  jobs,
  isLoading,
  activeVersion,
  onView,
}: TrainingHistoryTableProps) {
  const { t, i18n } = useTranslation()
  const locale = localeOf(i18n.resolvedLanguage)

  const columns: DataTableColumn<AnomalyRetrainJob>[] = [
    {
      key: 'index',
      header: t('anomalyModel.table.index'),
      dataColumn: 'index',
      align: 'center',
      render: (_job, index) => index + 1,
    },
    {
      key: 'startedAt',
      header: t('anomalyModel.history.startedAt'),
      align: 'center',
      minWidth: 160,
      sortValue: (job) => job.startedAt,
      render: (job) => formatDateTime(job.startedAt),
      mobileRole: 'title',
    },
    {
      key: 'version',
      header: t('anomalyModel.history.version'),
      minWidth: 200,
      sortValue: (job) => job.candidateVersion,
      render: (job) => (
        <span className="flex items-center gap-2">
          <span className="text-app font-medium">{job.candidateVersion ?? '—'}</span>
          {job.candidateVersion && job.candidateVersion === activeVersion && (
            <span className="soft-success status-badge">{t('anomalyModel.history.inUse')}</span>
          )}
        </span>
      ),
    },
    {
      key: 'status',
      header: t('anomalyModel.history.result'),
      dataColumn: 'status',
      align: 'center',
      sortValue: (job) => job.status,
      render: (job) => (
        <span className={`${JOB_TONES[job.status]} status-badge`}>
          {t(`anomalyModel.jobStatuses.${job.status}`)}
        </span>
      ),
    },
    {
      key: 'trigger',
      header: t('anomalyModel.history.trigger'),
      sortValue: (job) => job.trigger ?? '',
      render: (job) => t(`anomalyModel.triggers.${job.trigger ?? 'UI_RETRAIN'}`),
    },
    {
      key: 'f1',
      header: 'F1',
      align: 'right',
      sortValue: (job) => job.metrics?.candidate.f1,
      render: (job) => formatPercent(job.metrics?.candidate.f1, locale),
    },
    {
      key: 'precision',
      header: 'Precision',
      align: 'right',
      sortValue: (job) => job.metrics?.candidate.precision,
      render: (job) => formatPercent(job.metrics?.candidate.precision, locale),
    },
    {
      key: 'recall',
      header: 'Recall',
      align: 'right',
      sortValue: (job) => job.metrics?.candidate.recall,
      render: (job) => formatPercent(job.metrics?.candidate.recall, locale),
    },
    {
      key: 'falseAlerts',
      header: t('anomalyModel.history.falseAlerts'),
      align: 'right',
      sortValue: (job) => job.metrics?.candidate.falseAlertsPerRoomDay,
      render: (job) => formatNumber(job.metrics?.candidate.falseAlertsPerRoomDay, locale, 4),
    },
    {
      key: 'samples',
      header: t('anomalyModel.history.samples'),
      align: 'right',
      sortValue: (job) => job.data?.samples,
      render: (job) => formatNumber(job.data?.samples, locale),
    },
    {
      key: 'duration',
      header: t('anomalyModel.history.duration'),
      align: 'right',
      sortValue: (job) => job.durationSeconds,
      render: (job) => formatDuration(job.durationSeconds),
    },
    {
      key: 'requestedBy',
      header: t('anomalyModel.history.requestedBy'),
      minWidth: 160,
      sortValue: (job) => job.requestedBy ?? '',
      render: (job) => job.requestedBy ?? '—',
    },
    createActionsColumn<AnomalyRetrainJob>({
      header: t('anomalyModel.table.actions'),
      getActions: (job) => [
        {
          key: 'view',
          label: t('anomalyModel.history.view'),
          icon: Eye,
          onClick: () => onView(job),
        },
      ],
    }),
  ]

  return (
    <DataTable
      rows={jobs}
      columns={columns}
      getRowKey={(job) => job.id}
      isLoading={isLoading}
      tableId="anomaly-model.training-history"
      onRowClick={onView}
      emptyContent={t('anomalyModel.history.empty')}
    />
  )
}
