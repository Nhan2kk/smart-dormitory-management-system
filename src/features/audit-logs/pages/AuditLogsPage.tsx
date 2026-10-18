import { ExportButton } from '../../../common/components/ExportButton/ExportButton'
import { RefreshCcw, Search } from 'lucide-react'
import { useEffect, useMemo, useState } from 'react'
import { useAppStore } from '../../../app/store'
import {
  Button,
  PageSkeleton,
  Skeleton,
  SkeletonPageHeader,
  SkeletonTablePanel,
} from '../../../common/components'
import { auditLogApi, type AuditLogDto } from '../api/audit-log.api'
import { AuditLogsTable } from '../components/AuditLogsTable'
import { useFirstLoad } from '../../../common/hooks/useFirstLoad'

const DEFAULT_PAGE_SIZE = 20

export function AuditLogsPage() {
  const { notify } = useAppStore()
  const [logs, setLogs] = useState<AuditLogDto[]>([])
  const [keyword, setKeyword] = useState('')
  const [loading, setLoading] = useState(true)
  const [page, setPage] = useState(1)
  const [pageSize, setPageSize] = useState(DEFAULT_PAGE_SIZE)

  const loadLogs = async () => {
    setLoading(true)
    try {
      setLogs(await auditLogApi.getLatest())
    } catch (error) {
      notify(error instanceof Error ? error.message : 'Không thể tải nhật ký hệ thống', 'error')
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    let cancelled = false
    auditLogApi
      .getLatest()
      .then((data) => {
        if (!cancelled) setLogs(data)
      })
      .catch((error: unknown) => {
        if (!cancelled) {
          notify(error instanceof Error ? error.message : 'Không thể tải nhật ký hệ thống', 'error')
        }
      })
      .finally(() => {
        if (!cancelled) setLoading(false)
      })
    return () => {
      cancelled = true
    }
  }, [notify])

  const filteredLogs = useMemo(() => {
    const value = keyword.trim().toLocaleLowerCase('vi-VN')
    if (!value) return logs
    return logs.filter((log) =>
      [
        log.requestId,
        log.action,
        log.description,
        log.actorName,
        log.actorUsername,
        log.targetId,
        log.targetName,
        log.requestPath,
        log.ipAddress,
      ].some((field) => field?.toLocaleLowerCase('vi-VN').includes(value)),
    )
  }, [keyword, logs])

  const safePage = Math.min(page, Math.max(1, Math.ceil(filteredLogs.length / pageSize)))

  // Lần tải đầu đã xong; trước đó cả trang là khung chờ.
  const ready = useFirstLoad(loading)
  if (!ready)
    return (
      <PageSkeleton className="app-scrollbar flex h-full min-h-0 flex-col gap-3 overflow-y-auto text-[13px]">
        <SkeletonPageHeader title="Nhật ký hệ thống" actions={['w-28', 'w-28']} className="h-14" />
        <Skeleton className="mb-2 h-11 w-full max-w-xl rounded-lg" />
        <SkeletonTablePanel columns={7} className="flex-1" />
      </PageSkeleton>
    )

  return (
    <div className="app-scrollbar flex h-full min-h-0 flex-col gap-3 overflow-y-auto text-[13px]">
      <header className="shrink-0 justify-between h-14 flex items-center">
        <h1 className="text-app text-[22px] font-semibold">Nhật ký hệ thống</h1>
        <Button
          variant="secondary"
          onClick={() => void loadLogs()}
          disabled={loading}
          className="flex gap-2 justify-center items-center"
        >
          <RefreshCcw size={15} className={loading ? 'animate-spin' : ''} />
          Làm mới
        </Button>
        <ExportButton tableId="audit-logs.list" disabled={loading} />
      </header>

      <label className="border-app-border mb-2 bg-surface flex max-w-xl items-center rounded-lg border px-3">
        <Search className="text-app-muted" size={16} />
        <input
          value={keyword}
          onChange={(event) => {
            setKeyword(event.target.value)
            setPage(1)
          }}
          placeholder="Tìm request ID, người thao tác, hành động, đối tượng, endpoint..."
          className="text-app w-full bg-transparent px-2 py-2.5 outline-none"
        />
      </label>

      <section className="border-app-border bg-surface flex min-h-0 flex-1 flex-col overflow-hidden rounded-xl border">
        <AuditLogsTable
          logs={filteredLogs}
          isLoading={loading}
          currentPage={safePage}
          pageSize={pageSize}
          onPageChange={setPage}
          onPageSizeChange={(nextPageSize) => {
            setPageSize(nextPageSize)
            setPage(1)
          }}
        />
      </section>
    </div>
  )
}
