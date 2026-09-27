import {
  AlertOctagon,
  AlertTriangle,
  CheckCircle2,
  Clock,
  Cpu,
  Eye,
  Info,
  RefreshCw,
  Search,
  Sparkles,
} from 'lucide-react'
import { Button, DataTable, Dropdown } from '../../../common/components'
import type { DataTableColumn } from '../../../common/types'
import type { IotIncident } from '../../../common/types/iot-incident.type'

interface IotIncidentTableProps {
  incidents: IotIncident[]
  totalItems: number
  currentPage: number
  pageSize: number
  onPageChange: (page: number) => void
  onPageSizeChange: (size: number) => void
  roomCode: string
  onRoomCodeChange: (val: string) => void
  status: string
  onStatusChange: (val: string) => void
  severity: string
  onSeverityChange: (val: string) => void
  dataSource: string
  onDataSourceChange: (val: string) => void
  onRefresh: () => void
  onViewDetail: (incident: IotIncident) => void
  onAcknowledge: (incident: IotIncident) => void
  onResolve: (incident: IotIncident) => void
  canManage: boolean
  loading?: boolean
  liveConnected?: boolean
}

export function IotIncidentTable({
  incidents,
  totalItems,
  currentPage,
  pageSize,
  onPageChange,
  onPageSizeChange,
  roomCode,
  onRoomCodeChange,
  status,
  onStatusChange,
  severity,
  onSeverityChange,
  dataSource,
  onDataSourceChange,
  onRefresh,
  onViewDetail,
  onAcknowledge,
  onResolve,
  canManage,
  loading = false,
  liveConnected = false,
}: IotIncidentTableProps) {
  // Filter incidents locally by dataSource if selected (REAL vs SIMULATED)
  const filteredIncidents =
    dataSource === 'all'
      ? incidents
      : incidents.filter((inc) => inc.dataSource === dataSource)

  const columns: DataTableColumn<IotIncident>[] = [
    {
      key: 'index',
      header: 'STT',
      render: (_row, index) => currentPage * pageSize + index + 1,
      width: 50,
      align: 'center',
    },
    {
      key: 'roomCode',
      header: 'Phòng / Thiết bị',
      render: (row) => (
        <div className="flex flex-col">
          <span className="font-bold text-app">Phòng {row.roomCode}</span>
          <span className="text-app-muted text-xs font-mono">{row.deviceId}</span>
        </div>
      ),
      width: 140,
    },
    {
      key: 'dataSource',
      header: 'Nguồn',
      render: (row) =>
        row.dataSource === 'REAL' ? (
          <span className="inline-flex items-center gap-1 rounded-full bg-cyan-500/10 px-2 py-0.5 text-xs font-semibold text-cyan-600 border border-cyan-500/20">
            <Cpu size={11} /> REAL (A101)
          </span>
        ) : (
          <span className="inline-flex items-center gap-1 rounded-full bg-indigo-500/10 px-2 py-0.5 text-xs font-semibold text-indigo-500 border border-indigo-500/20">
            <Sparkles size={11} /> SIMULATED
          </span>
        ),
      width: 120,
    },
    {
      key: 'type',
      header: 'Loại sự cố & Lý do',
      render: (row) => (
        <div className="flex flex-col gap-0.5 max-w-sm">
          <span className="font-semibold text-xs text-app">{row.type}</span>
          {row.reasons && row.reasons.length > 0 ? (
            <span className="text-app-muted text-xs truncate" title={row.reasons.join('; ')}>
              {row.reasons[0]}
              {row.reasons.length > 1 && ` (+${row.reasons.length - 1} cảnh báo khác)`}
            </span>
          ) : (
            <span className="text-app-muted text-xs italic">Cảnh báo bất thường</span>
          )}
        </div>
      ),
    },
    {
      key: 'severity',
      header: 'Mức độ',
      render: (row) => {
        switch (row.severity) {
          case 'DANGER':
            return (
              <span className="inline-flex items-center gap-1 rounded-full bg-rose-500/10 px-2 py-0.5 text-xs font-bold text-rose-500 border border-rose-500/20">
                <AlertOctagon size={12} /> DANGER
              </span>
            )
          case 'WARNING':
            return (
              <span className="inline-flex items-center gap-1 rounded-full bg-amber-500/10 px-2 py-0.5 text-xs font-semibold text-amber-500 border border-amber-500/20">
                <AlertTriangle size={12} /> WARNING
              </span>
            )
          default:
            return (
              <span className="inline-flex items-center gap-1 rounded-full bg-blue-500/10 px-2 py-0.5 text-xs font-semibold text-blue-500 border border-blue-500/20">
                <Info size={12} /> INFO
              </span>
            )
        }
      },
      width: 110,
    },
    {
      key: 'riskScore',
      header: 'Điểm rủi ro (max)',
      render: (row) => {
        const score = row.riskScore || 0
        const pct = (score * 100).toFixed(0)
        const color = score >= 0.75 ? 'text-rose-500' : score >= 0.5 ? 'text-amber-500' : 'text-emerald-500'
        return (
          <div className="flex items-center gap-2">
            <div className="h-1.5 w-12 rounded-full bg-neutral-200 dark:bg-neutral-800 overflow-hidden">
              <div
                className={`h-full ${score >= 0.75 ? 'bg-rose-500' : score >= 0.5 ? 'bg-amber-500' : 'bg-emerald-500'}`}
                style={{ width: `${Math.min(100, Math.max(0, score * 100))}%` }}
              />
            </div>
            <span className={`text-xs font-bold ${color}`}>{pct}%</span>
          </div>
        )
      },
      width: 120,
    },
    {
      key: 'status',
      header: 'Trạng thái',
      render: (row) => {
        switch (row.status) {
          case 'OPEN':
            return (
              <span className="inline-flex items-center gap-1 rounded-full bg-rose-500/10 px-2 py-0.5 text-xs font-bold text-rose-500 border border-rose-500/20">
                <Clock size={12} /> OPEN
              </span>
            )
          case 'ACKNOWLEDGED':
            return (
              <span className="inline-flex items-center gap-1 rounded-full bg-amber-500/10 px-2 py-0.5 text-xs font-semibold text-amber-500 border border-amber-500/20">
                <Clock size={12} /> ACK
              </span>
            )
          case 'RESOLVED':
            return (
              <span className="inline-flex items-center gap-1 rounded-full bg-emerald-500/10 px-2 py-0.5 text-xs font-semibold text-emerald-500 border border-emerald-500/20">
                <CheckCircle2 size={12} /> RESOLVED
              </span>
            )
        }
      },
      width: 110,
    },
    {
      key: 'occurrenceCount',
      header: 'Lặp lại',
      render: (row) => (
        <span className="text-xs font-semibold text-app">
          {row.occurrenceCount || 1}x
        </span>
      ),
      width: 70,
      align: 'center',
    },
    {
      key: 'lastDetectedAt',
      header: 'Thời gian',
      render: (row) => (
        <span className="text-app-muted text-xs">
          {row.lastDetectedAt ? new Date(row.lastDetectedAt).toLocaleTimeString('vi-VN', { hour: '2-digit', minute: '2-digit' }) : '-'}
          <br />
          <span className="text-[10px]">
            {row.lastDetectedAt ? new Date(row.lastDetectedAt).toLocaleDateString('vi-VN') : ''}
          </span>
        </span>
      ),
      width: 100,
    },
    {
      key: 'actions',
      header: 'Thao tác',
      render: (row) => (
        <div className="flex items-center gap-1">
          <button
            type="button"
            onClick={() => onViewDetail(row)}
            title="Xem chi tiết sự cố"
            className="p-1.5 h-8 w-8 grid place-items-center rounded-lg border border-app-border text-app hover:bg-neutral-100 dark:hover:bg-neutral-800"
          >
            <Eye size={15} />
          </button>

          {canManage && row.status === 'OPEN' && (
            <Button
              type="button"
              variant="secondary"
              onClick={() => onAcknowledge(row)}
              title="Tiếp nhận sự cố (ACK)"
              className="text-[11px] px-2 py-1"
            >
              ACK
            </Button>
          )}

          {canManage && row.status !== 'RESOLVED' && (
            <Button
              type="button"
              variant="primary"
              onClick={() => onResolve(row)}
              title="Đánh dấu đã giải quyết"
              className="text-[11px] px-2 py-1"
            >
              Xử lý
            </Button>
          )}
        </div>
      ),
      width: 150,
      align: 'right',
    },
  ]

  return (
    <div className="border-app-border bg-surface flex flex-col gap-4 rounded-xl border p-4 shadow-sm">
      {/* Filter and Search Bar */}
      <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
        <div className="flex flex-wrap items-center gap-2">
          {/* Room Code Search */}
          <div className="relative w-44">
            <Search
              size={14}
              className="text-app-muted absolute left-2.5 top-1/2 -translate-y-1/2"
            />
            <input
              type="text"
              value={roomCode}
              onChange={(e) => onRoomCodeChange(e.target.value)}
              placeholder="Tìm theo phòng (A101)..."
              className="border-app-border bg-surface text-app w-full rounded-lg border py-1.5 pl-8 pr-3 text-xs placeholder:text-neutral-400 focus:outline-none focus:ring-1 focus:ring-primary"
            />
          </div>

          {/* Status Dropdown */}
          <Dropdown
            value={status}
            onChange={(val) => onStatusChange(String(val))}
            options={[
              { label: 'Tất cả trạng thái', value: 'all' },
              { label: 'Chưa xử lý (OPEN)', value: 'OPEN' },
              { label: 'Đang xử lý (ACK)', value: 'ACKNOWLEDGED' },
              { label: 'Đã giải quyết (RESOLVED)', value: 'RESOLVED' },
            ]}
            className="w-40 text-xs"
          />

          {/* Severity Dropdown */}
          <Dropdown
            value={severity}
            onChange={(val) => onSeverityChange(String(val))}
            options={[
              { label: 'Mọi mức độ', value: 'all' },
              { label: 'Nguy hiểm (DANGER)', value: 'DANGER' },
              { label: 'Cảnh báo (WARNING)', value: 'WARNING' },
              { label: 'Thông tin (INFO)', value: 'INFO' },
            ]}
            className="w-40 text-xs"
          />

          {/* Data Source Dropdown */}
          <Dropdown
            value={dataSource}
            onChange={(val) => onDataSourceChange(String(val))}
            options={[
              { label: 'Mọi nguồn dữ liệu', value: 'all' },
              { label: 'Phần cứng thật (REAL)', value: 'REAL' },
              { label: 'Mô phỏng (SIMULATED)', value: 'SIMULATED' },
            ]}
            className="w-44 text-xs"
          />
        </div>

        {/* Live Status and Refresh */}
        <div className="flex items-center gap-3">
          <div className="flex items-center gap-1.5 text-xs font-medium">
            <span
              className={`h-2.5 w-2.5 rounded-full ${
                liveConnected ? 'bg-emerald-500 animate-pulse' : 'bg-neutral-400'
              }`}
            />
            <span className={liveConnected ? 'text-emerald-600 dark:text-emerald-400' : 'text-app-muted'}>
              {liveConnected ? 'WebSocket Live Stream' : 'Offline Stream'}
            </span>
          </div>

          <button
            type="button"
            onClick={onRefresh}
            disabled={loading}
            className="flex items-center gap-1 text-xs rounded-lg border border-app-border bg-surface px-3 py-1.5 font-semibold text-app hover:bg-neutral-100 dark:hover:bg-neutral-800 disabled:opacity-50"
          >
            <RefreshCw size={13} className={loading ? 'animate-spin' : ''} />
            Làm mới
          </button>
        </div>
      </div>

      {/* Incident DataTable */}
      <DataTable
        rows={filteredIncidents}
        columns={columns}
        getRowKey={(inc) => inc.id}
        minWidth={980}
        isLoading={loading}
        pagination={{
          currentPage: currentPage + 1,
          pageSize,
          totalItems,
          onPageChange: (p) => onPageChange(p - 1),
          onPageSizeChange,
        }}
      />
    </div>
  )
}
