import { Calculator } from 'lucide-react'
import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { Pagination } from '../../../common/components/Pagination'
import { DataTable } from '../../../common/components/DataTable'
import type {
  DataTableColumn,
  DataTableSort,
  UtilityConsumptionRecord,
  UtilityMetric,
} from '../../../common/types'
import { formatDate } from '../../../common/utils/date'

type ConsumptionHistoryCardProps = {
  metric: UtilityMetric
  records: UtilityConsumptionRecord[]
  locale: string
  onSelectRecord: (record: UtilityConsumptionRecord) => void
}

export function ConsumptionHistoryCard({
  metric,
  records,
  locale,
  onSelectRecord,
}: ConsumptionHistoryCardProps) {
  const { t } = useTranslation()
  const [currentPage, setCurrentPage] = useState(1)
  const [pageSize, setPageSize] = useState(10)
  const [sort, setSort] = useState<DataTableSort>(null)
  const isElectricity = metric === 'electricity'
  // Có đủ dữ liệu ở client: sắp toàn bộ theo cột đang chọn (mặc định ngày mới nhất) rồi cắt trang.
  const sortValue: Record<string, (row: UtilityConsumptionRecord) => number> = {
    date: (row) => Date.parse(row.date),
    consumption: (row) => (isElectricity ? row.electricityConsumptionKwh : row.waterConsumptionM3),
    average: (row) => (isElectricity ? row.electricityAverageKw : row.waterAverageLiterPerHour),
    peak: (row) => (isElectricity ? row.electricityPeakKw : row.waterPeakLiterPerHour),
  }
  const activeSort = sort ?? { key: 'date', order: 'desc' as const }
  const valueOf = sortValue[activeSort.key] ?? sortValue.date
  const visibleRows = [...records]
    .sort(
      (left, right) => (valueOf(left) - valueOf(right)) * (activeSort.order === 'desc' ? -1 : 1),
    )
    .slice((currentPage - 1) * pageSize, currentPage * pageSize)
  const number = (value: number, digits = 2) =>
    new Intl.NumberFormat(locale, { maximumFractionDigits: digits }).format(value)
  const date = (value: string) => formatDate(new Date(`${value}T12:00:00+07:00`))
  const rateUnit = isElectricity ? 'kW' : t('studentUtilities.daily.literPerHour')

  // Card mobile: ngày + tiền ở hàng đầu, 3 chỉ số (tiêu thụ / trung bình / cao nhất) xếp 3 cột
  // ở hàng dưới thay cho 6 dòng riêng lẻ của layout tự sinh.
  const renderCard = (row: UtilityConsumptionRecord, index: number) => (
    <div className="space-y-2">
      <div className="flex items-center justify-between gap-2">
        <span className="text-app font-semibold">
          <span className="text-app-muted mr-1.5 font-normal">
            #{(currentPage - 1) * pageSize + index + 1}
          </span>
          {date(row.date)}
        </span>
      </div>
      <div className="border-app-border grid grid-cols-3 gap-2 border-t pt-2">
        <CardMetric
          label={t('studentUtilities.history.resourceConsumption', {
            resource: t(`studentUtilities.${metric}`),
          })}
          value={
            isElectricity
              ? `${number(row.electricityConsumptionKwh)} kWh`
              : `${number(row.waterConsumptionM3, 3)} m³`
          }
        />
        <CardMetric
          label={t('studentUtilities.history.averageRate')}
          value={`${number(isElectricity ? row.electricityAverageKw : row.waterAverageLiterPerHour)} ${rateUnit}`}
        />
        <CardMetric
          label={t('studentUtilities.history.peakRate')}
          value={`${number(isElectricity ? row.electricityPeakKw : row.waterPeakLiterPerHour)} ${rateUnit}`}
        />
      </div>
    </div>
  )

  const columns: DataTableColumn<UtilityConsumptionRecord>[] = [
    {
      key: 'index',
      header: t('common.sequenceNumber'),
      render: (_row, index) => (currentPage - 1) * pageSize + index + 1,
      dataColumn: 'index',
      width: 56,
      align: 'center',
    },
    {
      key: 'date',
      sortKey: 'date',
      header: t('studentUtilities.history.date'),
      render: (row) => date(row.date),
      minWidth: 110,
      align: 'center',
    },
    {
      key: 'consumption',
      sortKey: 'consumption',
      header: t('studentUtilities.history.resourceConsumption', {
        resource: t(`studentUtilities.${metric}`),
      }),
      render: (row) =>
        isElectricity
          ? `${number(row.electricityConsumptionKwh)} kWh`
          : `${number(row.waterConsumptionM3, 3)} m³`,
      minWidth: 150,
      align: 'right',
    },
    {
      key: 'average',
      sortKey: 'average',
      header: t('studentUtilities.history.averageRate'),
      render: (row) =>
        `${number(isElectricity ? row.electricityAverageKw : row.waterAverageLiterPerHour)} ${rateUnit}`,
      minWidth: 160,
      align: 'right',
    },
    {
      key: 'peak',
      sortKey: 'peak',
      header: t('studentUtilities.history.peakRate'),
      render: (row) =>
        `${number(isElectricity ? row.electricityPeakKw : row.waterPeakLiterPerHour)} ${rateUnit}`,
      minWidth: 150,
      align: 'right',
    },
  ]

  return (
    <section className="border-app-border bg-surface flex min-h-72 flex-col overflow-hidden rounded-xl border xl:h-full xl:min-h-0">
      <div className="flex shrink-0 items-center px-3 py-2">
        <h2 className="text-app flex items-center gap-2 text-sm font-semibold">
          <Calculator className="text-primary" size={19} />
          {t('studentUtilities.history.resourceTitle', {
            resource: t(`studentUtilities.${metric}`).toLocaleLowerCase(locale),
          })}
        </h2>
      </div>
      <div className="flex min-h-0 flex-1 flex-col overflow-visible px-2.5 md:overflow-hidden md:px-3">
        <DataTable
          pagination={false}
          columnTools={false}
          features={{
            sorting: {
              enabled: true,
              mode: 'server',
              value: sort,
              onChange: (next) => {
                setSort(next)
                setCurrentPage(1)
              },
            },
          }}
          rows={visibleRows}
          columns={columns}
          getRowKey={(row) => row.id}
          minWidth={820}
          onRowClick={onSelectRecord}
          renderCard={renderCard}
        />
      </div>
      <div className="border-app-border shrink-0 border-t p-2.5">
        <Pagination
          currentPage={currentPage}
          totalItems={records.length}
          pageSize={pageSize}
          pageSizeOptions={[10, 20, 50, 100, 200, 500]}
          onPageChange={setCurrentPage}
          onPageSizeChange={(value) => {
            setPageSize(value)
            setCurrentPage(1)
          }}
        />
      </div>
    </section>
  )
}

function CardMetric({ label, value }: { label: string; value: string }) {
  return (
    <div className="min-w-0">
      <p className="text-app-muted text-[11px] leading-tight">{label}</p>
      <p className="text-app mt-0.5 break-words font-medium leading-tight">{value}</p>
    </div>
  )
}
