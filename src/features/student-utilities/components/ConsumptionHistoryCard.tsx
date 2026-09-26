import { Calculator } from 'lucide-react'
import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { Pagination } from '../../../common/components/Pagination'
import { ResponsiveTable } from '../../../common/components/ResponsiveTable'
import type {
  DataTableColumn,
  UtilityConsumptionRecord,
  UtilityMetric,
} from '../../../common/types'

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
  const visibleRows = [...records]
    .sort((left, right) => right.date.localeCompare(left.date))
    .slice((currentPage - 1) * pageSize, currentPage * pageSize)
  const isElectricity = metric === 'electricity'
  const number = (value: number, digits = 2) =>
    new Intl.NumberFormat(locale, { maximumFractionDigits: digits }).format(value)
  const date = (value: string) =>
    new Intl.DateTimeFormat(locale, {
      timeZone: 'Asia/Ho_Chi_Minh', year: 'numeric', month: '2-digit', day: '2-digit',
    }).format(new Date(`${value}T12:00:00+07:00`))
  const currency = (value: number | null) =>
    value == null ? t('common.noData') : `${new Intl.NumberFormat(locale).format(value)} ${t('studentUtilities.currency')}`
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
        <strong className="text-primary">
          {currency(isElectricity ? row.electricityAmount : row.waterAmount)}
        </strong>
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
      header: t('studentUtilities.history.date'),
      render: (row) => date(row.date),
      minWidth: 110,
      align: 'center',
    },
    {
      key: 'consumption',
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
      key: 'amount',
      header: t('studentUtilities.history.resourceCost', {
        resource: t(`studentUtilities.${metric}`),
      }),
      render: (row) => currency(isElectricity ? row.electricityAmount : row.waterAmount),
      minWidth: 150,
      align: 'right',
    },
    {
      key: 'average',
      header: t('studentUtilities.history.averageRate'),
      render: (row) =>
        `${number(isElectricity ? row.electricityAverageKw : row.waterAverageLiterPerHour)} ${rateUnit}`,
      minWidth: 160,
      align: 'right',
    },
    {
      key: 'peak',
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
      <div className="app-scrollbar min-h-0 flex-1 overflow-auto px-2.5 md:px-3">
        <ResponsiveTable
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
