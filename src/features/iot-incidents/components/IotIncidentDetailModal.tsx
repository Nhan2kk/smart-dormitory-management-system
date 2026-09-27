import {
  AlertOctagon,
  AlertTriangle,
  CheckCircle2,
  Clock,
  Cpu,
  Info,
  Sparkles,
  X,
} from 'lucide-react'
import { useState } from 'react'
import { Button } from '../../../common/components'
import type { IotIncident } from '../../../common/types/iot-incident.type'

interface IotIncidentDetailModalProps {
  isOpen: boolean
  incident: IotIncident | null
  onClose: () => void
  onAcknowledge: (id: string) => Promise<void>
  onResolve: (id: string, note: string) => Promise<void>
  canManage: boolean
  loading?: boolean
}

export function IotIncidentDetailModal({
  isOpen,
  incident,
  onClose,
  onAcknowledge,
  onResolve,
  canManage,
  loading = false,
}: IotIncidentDetailModalProps) {
  const [resolutionNote, setResolutionNote] = useState('')
  const [isResolving, setIsResolving] = useState(false)
  const [actionLoading, setActionLoading] = useState(false)

  if (!isOpen || !incident) return null

  const handleAck = async () => {
    setActionLoading(true)
    try {
      await onAcknowledge(incident.id)
    } finally {
      setActionLoading(false)
    }
  }

  const handleResolveSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!resolutionNote.trim()) return
    setActionLoading(true)
    try {
      await onResolve(incident.id, resolutionNote.trim())
      setIsResolving(false)
      setResolutionNote('')
    } finally {
      setActionLoading(false)
    }
  }

  const getSeverityBadge = () => {
    switch (incident.severity) {
      case 'DANGER':
        return (
          <span className="inline-flex items-center gap-1 rounded-full bg-rose-500/10 px-2.5 py-0.5 text-xs font-semibold text-rose-500 border border-rose-500/20">
            <AlertOctagon size={13} />
            NGUY HIỂM (DANGER)
          </span>
        )
      case 'WARNING':
        return (
          <span className="inline-flex items-center gap-1 rounded-full bg-amber-500/10 px-2.5 py-0.5 text-xs font-semibold text-amber-500 border border-amber-500/20">
            <AlertTriangle size={13} />
            CẢNH BÁO (WARNING)
          </span>
        )
      default:
        return (
          <span className="inline-flex items-center gap-1 rounded-full bg-blue-500/10 px-2.5 py-0.5 text-xs font-semibold text-blue-500 border border-blue-500/20">
            <Info size={13} />
            THÔNG TIN (INFO)
          </span>
        )
    }
  }

  const getStatusBadge = () => {
    switch (incident.status) {
      case 'OPEN':
        return (
          <span className="inline-flex items-center gap-1 rounded-full bg-rose-500/10 px-2.5 py-0.5 text-xs font-semibold text-rose-500 border border-rose-500/20">
            <Clock size={13} />
            Mới phát hiện (OPEN)
          </span>
        )
      case 'ACKNOWLEDGED':
        return (
          <span className="inline-flex items-center gap-1 rounded-full bg-amber-500/10 px-2.5 py-0.5 text-xs font-semibold text-amber-500 border border-amber-500/20">
            <Clock size={13} />
            Đã tiếp nhận (ACK)
          </span>
        )
      case 'RESOLVED':
        return (
          <span className="inline-flex items-center gap-1 rounded-full bg-emerald-500/10 px-2.5 py-0.5 text-xs font-semibold text-emerald-500 border border-emerald-500/20">
            <CheckCircle2 size={13} />
            Đã giải quyết (RESOLVED)
          </span>
        )
    }
  }

  const isReal = incident.dataSource === 'REAL'

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4 backdrop-blur-sm">
      <div className="border-app-border bg-surface relative flex max-h-[90vh] w-full max-w-2xl flex-col rounded-2xl border shadow-2xl">
        {/* Header */}
        <div className="border-app-border flex items-center justify-between border-b px-6 py-4">
          <div className="flex items-center gap-3">
            <div className="flex flex-col">
              <div className="flex items-center gap-2">
                <span className="text-app text-lg font-bold">Phòng {incident.roomCode}</span>
                <span className="text-app-muted text-sm font-medium">({incident.deviceId})</span>
                {isReal ? (
                  <span className="inline-flex items-center gap-1 rounded-full bg-cyan-500/10 px-2 py-0.5 text-[11px] font-semibold text-cyan-500 border border-cyan-500/20">
                    <Cpu size={11} /> PHẦN CỨNG THỰC
                  </span>
                ) : (
                  <span className="inline-flex items-center gap-1 rounded-full bg-indigo-500/10 px-2 py-0.5 text-[11px] font-semibold text-indigo-500 border border-indigo-500/20">
                    <Sparkles size={11} /> MÔ PHỎNG (TESTBED)
                  </span>
                )}
              </div>
              <span className="text-app-muted text-xs">Loại: {incident.type}</span>
            </div>
          </div>
          <button
            onClick={onClose}
            className="text-app-muted hover:text-app grid h-8 w-8 place-items-center rounded-lg hover:bg-neutral-100 dark:hover:bg-neutral-800"
          >
            <X size={18} />
          </button>
        </div>

        {/* Content */}
        <div className="space-y-5 overflow-y-auto px-6 py-5 text-sm">
          {/* Status & Severity Badges */}
          <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl bg-neutral-500/5 p-3.5 border border-app-border">
            <div className="flex items-center gap-2">
              <span className="text-app-muted text-xs">Trạng thái:</span>
              {getStatusBadge()}
            </div>
            <div className="flex items-center gap-2">
              <span className="text-app-muted text-xs">Mức độ rủi ro:</span>
              {getSeverityBadge()}
            </div>
          </div>

          {/* Risk Model Scores (Hybrid Formula Max) */}
          <div className="rounded-xl border border-app-border p-4 bg-surface">
            <div className="flex items-center justify-between mb-3">
              <span className="text-app font-semibold text-xs tracking-wider uppercase">
                Chỉ số rủi ro kết hợp (Hybrid Risk Model: max)
              </span>
              <span className="text-app font-bold text-base">
                {((incident.riskScore || 0) * 100).toFixed(1)}%
              </span>
            </div>
            {/* Progress Bar */}
            <div className="h-2 w-full rounded-full bg-neutral-200 dark:bg-neutral-800 overflow-hidden mb-3">
              <div
                className={`h-full transition-all duration-500 ${
                  (incident.riskScore || 0) >= 0.75
                    ? 'bg-rose-500'
                    : (incident.riskScore || 0) >= 0.5
                    ? 'bg-amber-500'
                    : 'bg-emerald-500'
                }`}
                style={{ width: `${Math.min(100, Math.max(0, (incident.riskScore || 0) * 100))}%` }}
              />
            </div>

            <div className="grid grid-cols-3 gap-2 text-center text-xs">
              <div className="rounded-lg bg-neutral-500/5 p-2 border border-app-border">
                <div className="text-app-muted text-[11px]">Rule Risk</div>
                <div className="text-app font-bold mt-0.5">
                  {incident.ruleRisk !== undefined ? `${(incident.ruleRisk * 100).toFixed(1)}%` : 'N/A'}
                </div>
              </div>
              <div className="rounded-lg bg-neutral-500/5 p-2 border border-app-border">
                <div className="text-app-muted text-[11px]">ML Điện (IsoForest)</div>
                <div className="text-app font-bold mt-0.5">
                  {incident.mlElectricRisk !== undefined ? `${(incident.mlElectricRisk * 100).toFixed(1)}%` : 'N/A'}
                </div>
              </div>
              <div className="rounded-lg bg-neutral-500/5 p-2 border border-app-border">
                <div className="text-app-muted text-[11px]">ML Nước (IsoForest)</div>
                <div className="text-app font-bold mt-0.5">
                  {incident.mlWaterRisk !== undefined ? `${(incident.mlWaterRisk * 100).toFixed(1)}%` : 'N/A'}
                </div>
              </div>
            </div>
          </div>

          {/* Reasons List */}
          <div>
            <h4 className="text-app text-xs font-semibold uppercase tracking-wider mb-2">
              Nguyên nhân & Bất thường phát hiện ({incident.reasons?.length || 0})
            </h4>
            {incident.reasons && incident.reasons.length > 0 ? (
              <ul className="space-y-1.5">
                {incident.reasons.map((r, i) => (
                  <li
                    key={i}
                    className="flex items-start gap-2 rounded-lg bg-rose-500/5 border border-rose-500/10 p-2.5 text-xs text-app"
                  >
                    <AlertTriangle size={14} className="text-rose-500 mt-0.5 shrink-0" />
                    <span>{r}</span>
                  </li>
                ))}
              </ul>
            ) : (
              <p className="text-app-muted text-xs italic">Không có nguyên nhân chi tiết được ghi nhận.</p>
            )}
          </div>

          {/* Time & Occurrence info */}
          <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 text-xs">
            <div className="rounded-lg border border-app-border p-2.5">
              <span className="text-app-muted">Phát hiện lần đầu</span>
              <p className="text-app font-medium mt-1">
                {incident.firstDetectedAt
                  ? new Date(incident.firstDetectedAt).toLocaleString('vi-VN')
                  : 'N/A'}
              </p>
            </div>
            <div className="rounded-lg border border-app-border p-2.5">
              <span className="text-app-muted">Cập nhật gần nhất</span>
              <p className="text-app font-medium mt-1">
                {incident.lastDetectedAt
                  ? new Date(incident.lastDetectedAt).toLocaleString('vi-VN')
                  : 'N/A'}
              </p>
            </div>
            <div className="rounded-lg border border-app-border p-2.5">
              <span className="text-app-muted">Số lần lặp lại</span>
              <p className="text-app font-bold mt-1 text-primary">
                {incident.occurrenceCount || 1} lần
              </p>
            </div>
          </div>

          {/* Event ID and Associated Telemetry */}
          <div className="rounded-lg bg-neutral-500/5 p-3 text-xs border border-app-border space-y-1">
            <div className="flex justify-between">
              <span className="text-app-muted">Event ID (Deterministic):</span>
              <span className="text-app font-mono">{incident.eventId}</span>
            </div>
            {incident.readingIds && incident.readingIds.length > 0 && (
              <div className="flex justify-between items-center pt-1">
                <span className="text-app-muted">Mã bản ghi đo (Readings):</span>
                <span className="text-app font-mono text-[11px] truncate max-w-xs">
                  {incident.readingIds.join(', ')}
                </span>
              </div>
            )}
          </div>

          {/* Resolution Note if resolved */}
          {incident.status === 'RESOLVED' && (
            <div className="rounded-xl border border-emerald-500/20 bg-emerald-500/5 p-4 text-xs">
              <div className="flex items-center gap-1.5 text-emerald-600 font-semibold mb-1">
                <CheckCircle2 size={15} />
                Đã giải quyết bởi: {incident.resolvedBy || 'Hệ thống'} (
                {incident.resolvedAt ? new Date(incident.resolvedAt).toLocaleString('vi-VN') : ''})
              </div>
              <p className="text-app mt-2 whitespace-pre-wrap">
                {incident.resolutionNote || 'Không có ghi chú.'}
              </p>
            </div>
          )}

          {/* Resolve prompt form */}
          {canManage && isResolving && (
            <form onSubmit={handleResolveSubmit} className="space-y-3 rounded-xl border border-primary/20 bg-primary/5 p-4">
              <label className="block text-xs font-semibold text-app">
                Ghi chú khắc phục sự cố: <span className="text-rose-500">*</span>
              </label>
              <textarea
                value={resolutionNote}
                onChange={(e) => setResolutionNote(e.target.value)}
                placeholder="Nhập chi tiết biện pháp xử lý (VD: Đã sửa vòi nước rò rỉ, thiết bị hoạt động bình thường)..."
                required
                rows={3}
                className="border-app-border bg-surface text-app w-full rounded-lg border p-2.5 text-xs focus:outline-none focus:ring-1 focus:ring-primary"
              />
              <div className="flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setIsResolving(false)}
                  disabled={actionLoading}
                  className="rounded-lg border border-app-border bg-surface px-3 py-1.5 text-xs font-semibold text-app hover:bg-neutral-100 dark:hover:bg-neutral-800 disabled:opacity-50"
                >
                  Hủy
                </button>
                <Button
                  type="submit"
                  variant="primary"
                  className="text-xs px-3 py-1.5"
                  disabled={!resolutionNote.trim() || actionLoading}
                >
                  Xác nhận đóng sự cố
                </Button>
              </div>
            </form>
          )}
        </div>

        {/* Footer Actions */}
        <div className="border-app-border flex items-center justify-between border-t px-6 py-4">
          <button
            type="button"
            onClick={onClose}
            disabled={loading || actionLoading}
            className="rounded-lg border border-app-border bg-surface px-3 py-1.5 text-xs font-semibold text-app hover:bg-neutral-100 dark:hover:bg-neutral-800 disabled:opacity-50"
          >
            Đóng
          </button>

          <div className="flex items-center gap-2">
            {canManage && incident.status === 'OPEN' && (
              <Button
                type="button"
                variant="secondary"
                className="text-xs px-3 py-1.5"
                onClick={() => void handleAck()}
                disabled={isResolving || actionLoading}
              >
                Tiếp nhận (ACK)
              </Button>
            )}

            {canManage && incident.status !== 'RESOLVED' && !isResolving && (
              <Button
                type="button"
                variant="primary"
                className="text-xs px-3 py-1.5"
                onClick={() => setIsResolving(true)}
                disabled={actionLoading}
              >
                Đánh dấu đã giải quyết
              </Button>
            )}
          </div>
        </div>
      </div>
    </div>
  )
}
