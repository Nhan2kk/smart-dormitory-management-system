import {
  Activity,
  AlertTriangle,
  CheckCircle2,
  Clock,
  Droplets,
  Gauge,
  RefreshCw,
  Users,
  X,
  Zap,
} from 'lucide-react'
import { useEffect, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { Button } from '../../../common/components'
import type { RoomTelemetryDetail } from '../../../common/types/utility-management.type'
import { utilityApi } from '../api/utility.api'

interface RoomTelemetryDetailModalProps {
  roomCode: string | null
  open: boolean
  onClose: () => void
  locale?: string
}

export function RoomTelemetryDetailModal({
  roomCode,
  open,
  onClose,
  locale = 'vi-VN',
}: RoomTelemetryDetailModalProps) {
  const { t } = useTranslation()
  const [data, setData] = useState<RoomTelemetryDetail | null>(null)
  const [loading, setLoading] = useState(false)

  const loadData = async (code: string) => {
    setLoading(true)
    setData(null)
    try {
      const res = await utilityApi.getRoomDetail(code)
      setData(res)
    } catch {
      setData(null)
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    if (open && roomCode) {
      void Promise.resolve().then(() => loadData(roomCode))
    } else {
      void Promise.resolve().then(() => setData(null))
    }
  }, [open, roomCode])

  useEffect(() => {
    if (!open) return
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose()
    }
    window.addEventListener('keydown', handleKeyDown)
    return () => window.removeEventListener('keydown', handleKeyDown)
  }, [open, onClose])

  if (!open || !roomCode) return null

  const number = new Intl.NumberFormat(locale)
  const hasElectricity = Boolean(data?.electricityHourly?.length)
  const hasWater = Boolean(data?.waterHourly?.length)
  const formatDateTime = (value: string) => new Intl.DateTimeFormat(locale, {
    timeZone: 'Asia/Ho_Chi_Minh',
    year: 'numeric', month: '2-digit', day: '2-digit',
    hour: '2-digit', minute: '2-digit', hourCycle: 'h23',
  }).format(new Date(value))
  type ElectricityReading = NonNullable<RoomTelemetryDetail['electricityHourly']>[number]
  type WaterReading = NonNullable<RoomTelemetryDetail['waterHourly']>[number]
  const rowsByTime = new Map<string, { electricity?: ElectricityReading; water?: WaterReading }>()
  for (const reading of data?.electricityHourly ?? []) {
    rowsByTime.set(reading.recordedAt, { ...rowsByTime.get(reading.recordedAt), electricity: reading })
  }
  for (const reading of data?.waterHourly ?? []) {
    rowsByTime.set(reading.recordedAt, { ...rowsByTime.get(reading.recordedAt), water: reading })
  }
  const hourlyRows = [...rowsByTime.entries()]
    .sort(([left], [right]) => Date.parse(right) - Date.parse(left))
    .slice(0, 24)

  return (
    <div
      className="mobile-overlay fixed inset-0 z-[80] grid place-items-center overflow-y-auto p-4 sm:p-6"
      onMouseDown={onClose}
    >
      <section
        role="dialog"
        aria-modal="true"
        onMouseDown={(e) => e.stopPropagation()}
        className="border-app-border bg-surface flex w-full max-w-4xl flex-col max-h-[92vh] overflow-hidden rounded-2xl border shadow-2xl"
      >
        {/* Header */}
        <header className="border-app-border flex shrink-0 items-center justify-between border-b px-6 py-4">
          <div className="flex items-center gap-3">
            <span className="bg-primary/10 text-primary grid h-10 w-10 place-items-center rounded-xl">
              <Activity size={20} />
            </span>
            <div>
              <div className="flex items-center gap-2">
                <h2 className="text-app text-lg font-bold">
                  {t('utilityManagement.detail.title', { room: roomCode })}
                </h2>
                {data?.hasAnomaly ? (
                  <span className="soft-danger status-badge text-xs flex items-center gap-1 font-semibold">
                    <AlertTriangle size={13} /> {t('utilityManagement.status.anomaly')}
                  </span>
                ) : data ? (
                  <span className="soft-success status-badge text-xs flex items-center gap-1 font-semibold">
                    <CheckCircle2 size={13} /> {t('utilityManagement.status.normal')}
                  </span>
                ) : null}
              </div>
              <p className="text-app-muted text-xs flex items-center gap-3 mt-0.5">
                <span>{t('utilityManagement.building', { name: data?.buildingCode || roomCode.charAt(0) })}</span>
                <span>•</span>
                <span>{t('utilityManagement.table.floor', { floor: data?.floor || 1 })}</span>
                <span>•</span>
                <span className="flex items-center gap-1">
                  <Users size={12} /> {data?.occupantsCount ?? '--'} {t('utilityManagement.table.occupants')}
                </span>
                <span>•</span>
                <span className="flex items-center gap-1">
                  <Clock size={12} /> {t('utilityManagement.detail.lastUpdated')}:{' '}
                  {data?.lastReportedAt
                    ? formatDateTime(data.lastReportedAt)
                    : '--:--'}
                </span>
              </p>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <Button
              variant="secondary"
              onClick={() => void loadData(roomCode)}
              disabled={loading}
              className="px-2.5 py-1.5 text-xs"
            >
              <RefreshCw size={14} className={loading ? 'animate-spin' : ''} />
            </Button>
            <button
              type="button"
              onClick={onClose}
              className="text-app-muted interactive-muted rounded-lg p-2"
              aria-label="Đóng"
            >
              <X size={18} />
            </button>
          </div>
        </header>

        {/* Modal Body */}
        <div className="flex-1 overflow-y-auto p-6 space-y-5">
          {!loading && !data && <p className="text-app-muted text-center">{t('common.noData')}</p>}
          {data && <>
          {/* Anomaly banner if detected */}
          {data?.hasAnomaly && data.anomalyDescriptions && data.anomalyDescriptions.length > 0 && (
            <div className="rounded-xl border border-danger/30 bg-danger/10 p-4 text-danger flex items-start gap-3">
              <AlertTriangle className="shrink-0 mt-0.5" size={20} />
              <div>
                <strong className="block text-sm font-semibold">
                  {t('utilityManagement.detail.anomalyDetected')}
                </strong>
                <ul className="mt-1 text-xs list-disc list-inside space-y-0.5">
                  {data.anomalyDescriptions.map((desc, idx) => (
                    <li key={idx}>{desc}</li>
                  ))}
                </ul>
              </div>
            </div>
          )}

          {/* Real-time telemetry cards */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {/* Electricity PZEM-004T Card */}
            <div className="border-app-border rounded-xl border p-4 bg-surface-subtle">
              <div className="flex items-center justify-between pb-3 border-b border-app-border">
                <div className="flex items-center gap-2 text-warning font-semibold text-sm">
                  <Zap size={18} />
                  <span>{t('utilityManagement.detail.electricityMetrics')}</span>
                </div>
                <span className="text-[11px] font-mono text-app-muted bg-surface px-2 py-0.5 rounded border border-app-border">
                  Sensor PZEM-004T v3.0
                </span>
              </div>
              <div className="grid grid-cols-2 gap-3 mt-3">
                <div className="p-3 bg-surface rounded-lg border border-app-border">
                  <span className="text-app-muted text-xs block">{t('utilityManagement.detail.voltage')}</span>
                  <div className="text-app text-lg font-bold mt-1">
                    {hasElectricity && data ? number.format(data.currentVoltageV) : '--'} <span className="text-xs font-normal text-app-muted">V</span>
                  </div>
                </div>
                <div className="p-3 bg-surface rounded-lg border border-app-border">
                  <span className="text-app-muted text-xs block">{t('utilityManagement.detail.current')}</span>
                  <div className="text-app text-lg font-bold mt-1">
                    {hasElectricity && data ? number.format(data.currentCurrentA) : '--'} <span className="text-xs font-normal text-app-muted">A</span>
                  </div>
                </div>
                <div className="p-3 bg-surface rounded-lg border border-app-border">
                  <span className="text-app-muted text-xs block">{t('utilityManagement.detail.power')}</span>
                  <div className="text-app text-lg font-bold mt-1">
                    {hasElectricity && data ? number.format(data.currentPowerW) : '--'} <span className="text-xs font-normal text-app-muted">W</span>
                  </div>
                </div>
                <div className="p-3 bg-surface rounded-lg border border-app-border">
                  <span className="text-app-muted text-xs block">{t('utilityManagement.detail.totalEnergy')}</span>
                  <div className="text-primary text-lg font-bold mt-1">
                    {hasElectricity && data ? number.format(data.currentEnergyKwh) : '--'} <span className="text-xs font-normal text-app-muted">kWh</span>
                  </div>
                </div>
              </div>
            </div>

            {/* Water YF-S201 Card */}
            <div className="border-app-border rounded-xl border p-4 bg-surface-subtle">
              <div className="flex items-center justify-between pb-3 border-b border-app-border">
                <div className="flex items-center gap-2 text-info font-semibold text-sm">
                  <Droplets size={18} />
                  <span>{t('utilityManagement.detail.waterMetrics')}</span>
                </div>
                <span className="text-[11px] font-mono text-app-muted bg-surface px-2 py-0.5 rounded border border-app-border">
                  Sensor YF-S201 Hall
                </span>
              </div>
              <div className="grid grid-cols-2 gap-3 mt-3">
                <div className="p-3 bg-surface rounded-lg border border-app-border">
                  <span className="text-app-muted text-xs block">{t('utilityManagement.detail.flowRate')}</span>
                  <div className="text-app text-lg font-bold mt-1">
                    {hasWater && data ? number.format(data.currentFlowRateLpm) : '--'} <span className="text-xs font-normal text-app-muted">L/phút</span>
                  </div>
                </div>
                <div className="p-3 bg-surface rounded-lg border border-app-border">
                  <span className="text-app-muted text-xs block">{t('utilityManagement.detail.totalWaterLiters')}</span>
                  <div className="text-app text-lg font-bold mt-1">
                    {hasWater && data ? number.format(data.currentTotalLiters) : '--'} <span className="text-xs font-normal text-app-muted">Lít</span>
                  </div>
                </div>
                <div className="p-3 bg-surface rounded-lg border border-app-border col-span-2">
                  <span className="text-app-muted text-xs block">{t('utilityManagement.detail.totalWaterM3')}</span>
                  <div className="text-info text-lg font-bold mt-1">
                    {hasWater && data ? (data.currentTotalLiters / 1000).toFixed(3) : '--'} <span className="text-xs font-normal text-app-muted">m³</span>
                  </div>
                </div>
              </div>
            </div>
          </div>

          {/* Hourly Telemetry History */}
          <div className="border-app-border rounded-xl border overflow-hidden">
            <div className="bg-surface-subtle border-app-border border-b px-4 py-3 flex items-center justify-between">
              <h3 className="text-app font-semibold text-xs flex items-center gap-2">
                <Gauge size={15} className="text-primary" />
                {t('utilityManagement.detail.hourlyHistory')}
              </h3>
              <span className="text-app-muted text-xs">24 giờ gần nhất</span>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs border-collapse">
                <thead>
                  <tr className="border-b border-app-border bg-surface text-app-muted">
                    <th className="py-2.5 px-3 font-medium">Thời gian</th>
                    <th className="py-2.5 px-3 font-medium text-right">Điện (kWh)</th>
                    <th className="py-2.5 px-3 font-medium text-right">Công suất TB</th>
                    <th className="py-2.5 px-3 font-medium text-right">Nước (Lít)</th>
                    <th className="py-2.5 px-3 font-medium text-right">Lưu lượng TB</th>
                    <th className="py-2.5 px-3 font-medium text-center">Trạng thái AI</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-app-border">
                  {hourlyRows.length > 0 ? (
                    hourlyRows.map(([timestamp, readings]) => {
                      const electricityReading = readings.electricity
                      const waterReading = readings.water
                      const isAnomaly = electricityReading?.aiLabel?.status === 'ANOMALY' || waterReading?.aiLabel?.status === 'ANOMALY'
                      return (
                        <tr key={timestamp} className="hover:bg-surface-subtle/50 transition-colors">
                          <td className="py-2 px-3 font-mono text-app">
                            {formatDateTime(timestamp)}
                          </td>
                          <td className="py-2 px-3 text-right font-medium text-app">
                            {electricityReading?.metrics ? number.format(electricityReading.metrics.consumptionKwh) : '--'}
                          </td>
                          <td className="py-2 px-3 text-right text-app-muted">
                            {electricityReading?.metrics ? `${number.format(electricityReading.metrics.avgPowerW)} W` : '--'}
                          </td>
                          <td className="py-2 px-3 text-right font-medium text-app">
                            {waterReading?.metrics ? number.format(waterReading.metrics.consumptionLiters) : '--'}
                          </td>
                          <td className="py-2 px-3 text-right text-app-muted">
                            {waterReading?.metrics ? `${number.format(waterReading.metrics.avgFlowRateLpm)} L/m` : '--'}
                          </td>
                          <td className="py-2 px-3 text-center">
                            {isAnomaly ? (
                              <span className="soft-danger status-badge text-[11px] py-0.5 px-1.5">
                                Cảnh báo
                              </span>
                            ) : (
                              <span className="soft-success status-badge text-[11px] py-0.5 px-1.5">
                                Chuẩn
                              </span>
                            )}
                          </td>
                        </tr>
                      )
                    })
                  ) : (
                    <tr>
                      <td colSpan={6} className="text-center py-6 text-app-muted">
                        Chưa có lịch sử đo đạc cho phòng này trong 24 giờ qua.
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </div>
          </>}
        </div>

        {/* Footer */}
        <footer className="border-app-border flex justify-end border-t px-6 py-3.5 bg-surface-subtle">
          <Button variant="secondary" onClick={onClose}>
            {t('common.close')}
          </Button>
        </footer>
      </section>
    </div>
  )
}
