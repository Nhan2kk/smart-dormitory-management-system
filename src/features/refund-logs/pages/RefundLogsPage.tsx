import { ArrowLeftRight, HandCoins, LogOut, Wallet } from 'lucide-react'
import { useCallback, useEffect, useMemo, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { useAppStore } from '../../../app/store'
import {
  RefreshButton,
  PageSkeleton,
  SearchDateRange,
  SearchSelect,
  SearchToolbar,
  SkeletonPageHeader,
  SkeletonStatCards,
  SkeletonTablePanel,
  StatCard,
  StatCardGrid,
  StayTermDropdown,
} from '../../../common/components'
import { ExportButton } from '../../../common/components/ExportButton/ExportButton'
import { getErrorMessage } from '../../../common/services/interceptor'
import { localizeSystemText } from '../../../common/utils/system-text'
import {
  refundLogApi,
  type RefundLogItem,
  type RefundLogSearchResult,
  type RefundSource,
} from '../api/refund-log.api'
import { RefundLogDetailDialog } from '../components/RefundLogDetailDialog'
import { RefundLogsTable } from '../components/RefundLogsTable'
import { formatRefundMoney } from '../utils/refund-format'
import { useFirstLoad } from '../../../common/hooks/useFirstLoad'
import { useStayTermFilter } from '../../../common/hooks/useStayTermFilter'

const DEFAULT_PAGE_SIZE = 20

type Filters = { source: '' | RefundSource; fromDate: string; toDate: string }
const DEFAULT_FILTERS: Filters = { source: '', fromDate: '', toDate: '' }

/**
 * Nhật ký hoàn tiền (admin): mọi lần KTX chuyển tiền hoàn cho sinh viên khi trả phòng / chuyển phòng,
 * kèm mã hoàn tiền, sinh viên, tài khoản nhận, hoàn cho khoản nào, số tiền, người hoàn, thời điểm và
 * minh chứng. Lọc theo từ khóa, kỳ lưu trú (mặc định kỳ hiện tại), nguồn, khoảng ngày; xuất Excel; xem chi tiết.
 */
export function RefundLogsPage() {
  const { t, i18n } = useTranslation()
  const { notify } = useAppStore()
  const [keyword, setKeyword] = useState('')
  const [filters, setFilters] = useState<Filters>(DEFAULT_FILTERS)
  const [result, setResult] = useState<RefundLogSearchResult | null>(null)
  const [loading, setLoading] = useState(true)
  const [page, setPage] = useState(1)
  const [pageSize, setPageSize] = useState(DEFAULT_PAGE_SIZE)
  const [detail, setDetail] = useState<RefundLogItem | null>(null)
  const [stayTerm, setStayTerm] = useState('')
  const stayTerms = useStayTermFilter(setStayTerm)
  const { ready: stayTermsReady, dateRange } = stayTerms

  const load = useCallback(async () => {
    if (!stayTermsReady) return
    setLoading(true)
    const range = dateRange(stayTerm, filters.fromDate, filters.toDate)
    try {
      setResult(
        await refundLogApi.search({
          keyword: keyword || undefined,
          source: filters.source || undefined,
          fromDate: range.from,
          toDate: range.to,
        }),
      )
    } catch (e) {
      notify(localizeSystemText(getErrorMessage(e), t), 'error')
    } finally {
      setLoading(false)
    }
  }, [stayTermsReady, dateRange, stayTerm, keyword, filters, notify, t])

  useEffect(() => {
    const timer = window.setTimeout(() => void load(), 0)
    return () => window.clearTimeout(timer)
  }, [load])

  const items = useMemo(() => result?.items ?? [], [result])
  const bySource = (source: RefundSource) => items.filter((i) => i.source === source)
  const sum = (rows: RefundLogItem[]) => rows.reduce((total, r) => total + r.amount, 0)
  const money = (value: number) => formatRefundMoney(value, i18n.language)
  const checkout = bySource('ROOM_CHECKOUT')
  const transfer = bySource('ROOM_TRANSFER')

  // Lần tải đầu đã xong; trước đó cả trang là khung chờ.
  const ready = useFirstLoad(loading)
  if (!ready)
    return (
      <PageSkeleton className="app-scrollbar flex h-full min-h-0 flex-col gap-3 overflow-y-auto text-[13px]">
        <SkeletonPageHeader
          title={t('refundLogs.title')}
          actions={['w-28', 'w-28']}
          className="h-14"
        />
        <SkeletonStatCards count={4} size="sm" />
        <SkeletonTablePanel toolbar columns={8} className="min-h-[520px] flex-1 xl:min-h-0" />
      </PageSkeleton>
    )

  return (
    <div className="app-scrollbar flex h-full min-h-0 flex-col gap-3 overflow-y-auto text-[13px]">
      <header className="flex h-14 shrink-0 items-center justify-between gap-2">
        <h1 className="text-app text-[22px] font-semibold">{t('refundLogs.title')}</h1>
        <div className="flex items-center gap-2">
          <ExportButton tableId="refund-logs.list" disabled={loading} />
          <RefreshButton onClick={() => void load()} loading={loading} />
        </div>
      </header>

      <StatCardGrid count={4}>
        <StatCard
          size="sm"
          tone="blue"
          icon={HandCoins}
          label={t('refundLogs.summary.count')}
          value={result?.count ?? 0}
          loading={loading}
        />
        <StatCard
          size="sm"
          tone="green"
          icon={Wallet}
          label={t('refundLogs.summary.total')}
          value={money(result?.totalAmount ?? 0)}
          loading={loading}
        />
        <StatCard
          size="sm"
          tone="violet"
          icon={LogOut}
          label={t('refundLogs.sources.ROOM_CHECKOUT')}
          value={money(sum(checkout))}
          meta={[{ label: t('refundLogs.summary.times'), value: checkout.length }]}
          loading={loading}
          active={filters.source === 'ROOM_CHECKOUT'}
          onClick={() => {
            setFilters((f) => ({
              ...f,
              source: f.source === 'ROOM_CHECKOUT' ? '' : 'ROOM_CHECKOUT',
            }))
            setPage(1)
          }}
        />
        <StatCard
          size="sm"
          tone="orange"
          icon={ArrowLeftRight}
          label={t('refundLogs.sources.ROOM_TRANSFER')}
          value={money(sum(transfer))}
          meta={[{ label: t('refundLogs.summary.times'), value: transfer.length }]}
          loading={loading}
          active={filters.source === 'ROOM_TRANSFER'}
          onClick={() => {
            setFilters((f) => ({
              ...f,
              source: f.source === 'ROOM_TRANSFER' ? '' : 'ROOM_TRANSFER',
            }))
            setPage(1)
          }}
        />
      </StatCardGrid>

      <section className="border-app-border bg-surface flex min-h-[520px] flex-1 flex-col overflow-hidden rounded-xl border xl:min-h-0">
        <SearchToolbar<Filters>
          inline
          className="border-app-border shrink-0 border-b p-3"
          keyword={keyword}
          onSearch={(value) => {
            setKeyword(value)
            setPage(1)
          }}
          placeholder={t('refundLogs.searchPlaceholder')}
          leading={
            <StayTermDropdown
              filter={stayTerms}
              value={stayTerm}
              onChange={(value) => {
                setStayTerm(value)
                setPage(1)
              }}
            />
          }
          filters={filters}
          defaultFilters={DEFAULT_FILTERS}
          onApply={(next) => {
            setFilters(next)
            setPage(1)
          }}
          activeChips={[
            ...(filters.source
              ? [{ key: 'source' as const, label: t(`refundLogs.sources.${filters.source}`) }]
              : []),
            ...(filters.fromDate
              ? [
                  {
                    key: 'fromDate' as const,
                    label: `${t('refundLogs.fromDate')} ${filters.fromDate}`,
                  },
                ]
              : []),
            ...(filters.toDate
              ? [{ key: 'toDate' as const, label: `${t('refundLogs.toDate')} ${filters.toDate}` }]
              : []),
          ]}
          renderFields={(draft, setField) => (
            <>
              <SearchSelect
                label={t('refundLogs.columns.source')}
                value={draft.source}
                onChange={(value) => setField('source', value as Filters['source'])}
                options={[
                  { value: '', label: t('refundLogs.allSources') },
                  { value: 'ROOM_CHECKOUT', label: t('refundLogs.sources.ROOM_CHECKOUT') },
                  { value: 'ROOM_TRANSFER', label: t('refundLogs.sources.ROOM_TRANSFER') },
                ]}
              />
              <SearchDateRange
                label={t('refundLogs.dateRange')}
                from={draft.fromDate}
                to={draft.toDate}
                onFromChange={(value) => setField('fromDate', value)}
                onToChange={(value) => setField('toDate', value)}
              />
            </>
          )}
        />
        <RefundLogsTable
          rows={items}
          isLoading={loading}
          currentPage={page}
          pageSize={pageSize}
          onPageChange={setPage}
          onPageSizeChange={(size) => {
            setPageSize(size)
            setPage(1)
          }}
          onDetail={setDetail}
        />
      </section>

      {detail && <RefundLogDetailDialog item={detail} onClose={() => setDetail(null)} />}
    </div>
  )
}
