import { ExportButton } from '../../../common/components/ExportButton/ExportButton'
import { useReportExportSource } from '../../../common/hooks/useReportExportSource'
import { useCallback, useEffect, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { useParams } from 'react-router'
import { useAuthStore } from '../../../app/store/auth.store'
import { useAppStore } from '../../../app/store'
import { PERMISSIONS } from '../../../common/constants/permissions'
import { hasPermission } from '../../../common/utils/permission'
import type {
  IotIncident,
  IotIncidentVerdict,
  IotIncidentSeverity,
  IotIncidentStatus,
  IotIncidentSummaryData,
} from '../../../common/types/iot-incident.type'
import { iotIncidentTypeLabel, localizeSystemText } from '../../../common/utils/system-text'
import { iotIncidentApi } from '../api/iot-incident.api'
import { connectIotIncidentSocket } from '../api/iot-incident.socket'
import { IotIncidentDetailModal } from '../components/IotIncidentDetailModal'
import { IotIncidentSummary } from '../components/IotIncidentSummary'
import { IotIncidentTable } from '../components/IotIncidentTable'
import type { DataTableSort } from '../../../common/types'
import { sortQuery } from '../../../common/utils/search-body'
import {
  PageSkeleton,
  SkeletonPageHeader,
  SkeletonStatCards,
  SkeletonTablePanel,
  RefreshButton,
} from '../../../common/components'
import { useFirstLoad } from '../../../common/hooks/useFirstLoad'

export function IotIncidentsPage() {
  const { id: routeIncidentId } = useParams<{ id?: string }>()
  const { t } = useTranslation()
  const { notify } = useAppStore()
  const { user, session } = useAuthStore()
  const canManage = hasPermission(user, PERMISSIONS.AI_ALERT_PROCESS)

  const [incidents, setIncidents] = useState<IotIncident[]>([])
  const [totalItems, setTotalItems] = useState(0)
  const [currentPage, setCurrentPage] = useState(0)
  const [pageSize, setPageSize] = useState(10)
  const [sort, setSort] = useState<DataTableSort>(null)

  // Filters
  const [roomCode, setRoomCode] = useState('')
  const [status, setStatus] = useState<string>('all')
  const [severity, setSeverity] = useState<string>('all')

  const [loading, setLoading] = useState(false)
  const [liveConnected, setLiveConnected] = useState(false)

  // Modal detail
  const [selectedIncident, setSelectedIncident] = useState<IotIncident | null>(null)
  const [modalOpen, setModalOpen] = useState(false)

  // Summary state
  const [summary, setSummary] = useState<IotIncidentSummaryData>({
    totalIncidents: 0,
    openIncidents: 0,
    acknowledgedIncidents: 0,
    resolvedIncidents: 0,
    criticalDangerIncidents: 0,
  })

  const computeSummary = (items: IotIncident[]) => {
    return {
      totalIncidents: items.length,
      openIncidents: items.filter((i) => i.status === 'OPEN').length,
      acknowledgedIncidents: items.filter((i) => i.status === 'ACKNOWLEDGED').length,
      resolvedIncidents: items.filter((i) => i.status === 'RESOLVED').length,
      criticalDangerIncidents: items.filter(
        (i) => i.severity === 'DANGER' && i.status !== 'RESOLVED',
      ).length,
    }
  }

  useReportExportSource('iot-incidents.list', (page) =>
    iotIncidentApi.getIncidents({
      page,
      size: 100,
      roomCode: roomCode || undefined,
      status: status === 'all' ? undefined : (status as IotIncidentStatus),
      severity: severity === 'all' ? undefined : (severity as IotIncidentSeverity),
    }),
  )

  const loadIncidents = useCallback(async () => {
    setLoading(true)
    try {
      const res = await iotIncidentApi.getIncidents({
        page: currentPage,
        size: pageSize,
        roomCode: roomCode || undefined,
        status: status === 'all' ? undefined : (status as IotIncidentStatus),
        severity: severity === 'all' ? undefined : (severity as IotIncidentSeverity),
        ...sortQuery(sort),
      })

      setIncidents(res.content)
      setTotalItems(res.totalElements)
      setSummary(computeSummary(res.content))
    } catch {
      notify(t('iotIncidents.messages.loadFailed'), 'error')
    } finally {
      setLoading(false)
    }
  }, [currentPage, pageSize, roomCode, status, severity, sort, notify, t])

  useEffect(() => {
    const timer = window.setTimeout(() => {
      void loadIncidents()
    }, 0)
    return () => window.clearTimeout(timer)
  }, [loadIncidents])

  // Handle direct navigation via route `/management/iot-incidents/:id`
  useEffect(() => {
    if (routeIncidentId) {
      void iotIncidentApi
        .getIncidentById(routeIncidentId)
        .then((detail) => {
          setSelectedIncident(detail)
          setModalOpen(true)
        })
        .catch(() => {
          notify(t('iotIncidents.messages.notFound', { id: routeIncidentId }), 'error')
        })
    }
  }, [routeIncidentId, notify, t])

  // Real-time WebSocket connection to `/topic/iot/incidents`
  useEffect(() => {
    const token = session?.accessToken || ''
    const disconnect = connectIotIncidentSocket(token, {
      onConnected: (connected) => {
        setLiveConnected(connected)
      },
      onIncidentUpdate: (updatedIncident) => {
        setIncidents((prev) => {
          const index = prev.findIndex(
            (i) => i.id === updatedIncident.id || i.eventId === updatedIncident.eventId,
          )
          let next: IotIncident[]
          if (index >= 0) {
            next = [...prev]
            next[index] = updatedIncident
          } else {
            next = [updatedIncident, ...prev]
          }
          setSummary(computeSummary(next))
          return next
        })

        // Also update selected detail modal if open
        setSelectedIncident((current) => {
          if (
            current &&
            (current.id === updatedIncident.id || current.eventId === updatedIncident.eventId)
          ) {
            return updatedIncident
          }
          return current
        })

        notify(
          t('iotIncidents.messages.updated', {
            type: iotIncidentTypeLabel(updatedIncident.type, t),
            room: updatedIncident.roomCode,
          }),
          'warning',
        )
      },
    })

    return () => {
      disconnect()
    }
  }, [notify, session?.accessToken, t])

  const handleAcknowledge = async (id: string) => {
    try {
      const updated = await iotIncidentApi.acknowledgeIncident(id)
      notify(t('iotIncidents.messages.acknowledged', { room: updated.roomCode }), 'success')
      setIncidents((prev) => prev.map((item) => (item.id === id ? updated : item)))
      if (selectedIncident?.id === id) {
        setSelectedIncident(updated)
      }
      setSummary((prev) => ({
        ...prev,
        openIncidents: Math.max(0, prev.openIncidents - 1),
        acknowledgedIncidents: prev.acknowledgedIncidents + 1,
      }))
    } catch (err: unknown) {
      notify(
        err instanceof Error
          ? localizeSystemText(err.message, t)
          : t('iotIncidents.messages.acknowledgeFailed'),
        'error',
      )
    }
  }

  const handleResolve = async (id: string, note: string, verdict: IotIncidentVerdict) => {
    try {
      const updated = await iotIncidentApi.resolveIncident(id, { resolutionNote: note, verdict })
      notify(t('iotIncidents.messages.resolved', { room: updated.roomCode }), 'success')
      setIncidents((prev) => prev.map((item) => (item.id === id ? updated : item)))
      if (selectedIncident?.id === id) {
        setSelectedIncident(updated)
      }
      setSummary((prev) => ({
        ...prev,
        openIncidents: prev.openIncidents > 0 ? prev.openIncidents - 1 : 0,
        acknowledgedIncidents: prev.acknowledgedIncidents > 0 ? prev.acknowledgedIncidents - 1 : 0,
        resolvedIncidents: prev.resolvedIncidents + 1,
      }))
    } catch (err: unknown) {
      notify(
        err instanceof Error
          ? localizeSystemText(err.message, t)
          : t('iotIncidents.messages.resolveFailed'),
        'error',
      )
    }
  }

  const handleOpenDetail = (incident: IotIncident) => {
    setSelectedIncident(incident)
    setModalOpen(true)
  }

  // Lần tải đầu đã xong; trước đó cả trang là khung chờ.
  const ready = useFirstLoad(loading)
  if (!ready)
    return (
      <PageSkeleton className="flex h-full min-h-0 flex-col gap-2">
        <SkeletonPageHeader title={t('iotIncidents.title')} actions={['w-28']} className="h-14" />
        <SkeletonStatCards count={4} />
        <SkeletonTablePanel toolbar columns={8} className="flex-1" />
      </PageSkeleton>
    )

  return (
    <div className="flex h-full min-h-0 flex-col gap-2">
      {/* Page Title */}
      <header className="shrink-0 h-14 flex items-center justify-between gap-3">
        <h1 className="text-app text-[22px] font-semibold">{t('iotIncidents.title')}</h1>
        <div className="flex items-center gap-2">
          <ExportButton tableId="iot-incidents.list" disabled={loading} />
          <RefreshButton onClick={() => void loadIncidents()} loading={loading} />
        </div>
      </header>

      {/* KPI Summary Cards */}
      <IotIncidentSummary
        summary={summary}
        activeStatus={status}
        onStatusSelect={(value) => {
          setStatus(value)
          setCurrentPage(0)
        }}
      />

      {/* Incident Table */}
      <IotIncidentTable
        incidents={incidents}
        totalItems={totalItems}
        currentPage={currentPage}
        pageSize={pageSize}
        onPageChange={setCurrentPage}
        onPageSizeChange={setPageSize}
        sort={sort}
        onSortChange={(next) => {
          setSort(next)
          setCurrentPage(0)
        }}
        roomCode={roomCode}
        onRoomCodeChange={setRoomCode}
        status={status}
        onStatusChange={setStatus}
        severity={severity}
        onSeverityChange={setSeverity}
        onViewDetail={handleOpenDetail}
        onAcknowledge={(inc) => void handleAcknowledge(inc.id)}
        onResolve={handleOpenDetail}
        canManage={canManage}
        loading={loading}
        liveConnected={liveConnected}
      />

      {/* Detail & Action Modal */}
      <IotIncidentDetailModal
        isOpen={modalOpen}
        incident={selectedIncident}
        onClose={() => {
          setModalOpen(false)
          setSelectedIncident(null)
        }}
        onAcknowledge={handleAcknowledge}
        onResolve={handleResolve}
        canManage={canManage}
      />
    </div>
  )
}
