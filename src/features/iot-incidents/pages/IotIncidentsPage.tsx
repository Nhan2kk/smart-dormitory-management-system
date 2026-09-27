import { ShieldAlert } from 'lucide-react'
import { useCallback, useEffect, useState } from 'react'
import { useParams } from 'react-router'
import { useAuthStore } from '../../../app/store/auth.store'
import { useAppStore } from '../../../app/store'
import { PERMISSIONS } from '../../../common/constants/permissions'
import { hasPermission } from '../../../common/utils/permission'
import type {
  IotIncident,
  IotIncidentSeverity,
  IotIncidentStatus,
  IotIncidentSummaryData,
} from '../../../common/types/iot-incident.type'
import { iotIncidentApi } from '../api/iot-incident.api'
import { connectIotIncidentSocket } from '../api/iot-incident.socket'
import { IotIncidentDetailModal } from '../components/IotIncidentDetailModal'
import { IotIncidentSummary } from '../components/IotIncidentSummary'
import { IotIncidentTable } from '../components/IotIncidentTable'

export function IotIncidentsPage() {
  const { id: routeIncidentId } = useParams<{ id?: string }>()
  const { notify } = useAppStore()
  const { user } = useAuthStore()
  const canManage = hasPermission(user, PERMISSIONS.IOT_MANAGE)

  const [incidents, setIncidents] = useState<IotIncident[]>([])
  const [totalItems, setTotalItems] = useState(0)
  const [currentPage, setCurrentPage] = useState(0)
  const [pageSize, setPageSize] = useState(10)

  // Filters
  const [roomCode, setRoomCode] = useState('')
  const [status, setStatus] = useState<string>('all')
  const [severity, setSeverity] = useState<string>('all')
  const [dataSource, setDataSource] = useState<string>('all')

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
    realIncidents: 0,
    simulatedIncidents: 0,
  })

  const computeSummary = (items: IotIncident[]) => {
    return {
      totalIncidents: items.length,
      openIncidents: items.filter((i) => i.status === 'OPEN').length,
      acknowledgedIncidents: items.filter((i) => i.status === 'ACKNOWLEDGED').length,
      resolvedIncidents: items.filter((i) => i.status === 'RESOLVED').length,
      criticalDangerIncidents: items.filter((i) => i.severity === 'DANGER' && i.status !== 'RESOLVED').length,
      realIncidents: items.filter((i) => i.dataSource === 'REAL').length,
      simulatedIncidents: items.filter((i) => i.dataSource === 'SIMULATED').length,
    }
  }

  const loadIncidents = useCallback(async () => {
    setLoading(true)
    try {
      const res = await iotIncidentApi.getIncidents({
        page: currentPage,
        size: pageSize,
        roomCode: roomCode || undefined,
        status: status === 'all' ? undefined : (status as IotIncidentStatus),
        severity: severity === 'all' ? undefined : (severity as IotIncidentSeverity),
      })

      setIncidents(res.content)
      setTotalItems(res.totalElements)
      setSummary(computeSummary(res.content))
    } catch {
      notify('Không thể tải danh sách sự cố IoT', 'error')
    } finally {
      setLoading(false)
    }
  }, [currentPage, pageSize, roomCode, status, severity, notify])

  useEffect(() => {
    const timer = window.setTimeout(() => { void loadIncidents() }, 0)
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
          notify(`Không tìm thấy sự cố với ID: ${routeIncidentId}`, 'error')
        })
    }
  }, [routeIncidentId, notify])

  // Real-time WebSocket connection to `/topic/iot/incidents`
  useEffect(() => {
    const token = localStorage.getItem('access_token') || ''
    const disconnect = connectIotIncidentSocket(token, {
      onConnected: (connected) => {
        setLiveConnected(connected)
      },
      onIncidentUpdate: (updatedIncident) => {
        setIncidents((prev) => {
          const index = prev.findIndex((i) => i.id === updatedIncident.id || i.eventId === updatedIncident.eventId)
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
          if (current && (current.id === updatedIncident.id || current.eventId === updatedIncident.eventId)) {
            return updatedIncident
          }
          return current
        })

        notify(`Sự cố ${updatedIncident.type} tại phòng ${updatedIncident.roomCode} vừa được cập nhật`, 'warning')
      },
    })

    return () => {
      disconnect()
    }
  }, [notify])

  const handleAcknowledge = async (id: string) => {
    try {
      const updated = await iotIncidentApi.acknowledgeIncident(id)
      notify(`Đã tiếp nhận xử lý sự cố phòng ${updated.roomCode}`, 'success')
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
      notify(err instanceof Error ? err.message : 'Lỗi khi tiếp nhận sự cố', 'error')
    }
  }

  const handleResolve = async (id: string, note: string) => {
    try {
      const updated = await iotIncidentApi.resolveIncident(id, { resolutionNote: note })
      notify(`Đã hoàn tất xử lý sự cố phòng ${updated.roomCode}`, 'success')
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
      notify(err instanceof Error ? err.message : 'Lỗi khi đóng sự cố', 'error')
    }
  }

  const handleOpenDetail = (incident: IotIncident) => {
    setSelectedIncident(incident)
    setModalOpen(true)
  }

  return (
    <div className="flex flex-col gap-6 p-6">
      {/* Page Title */}
      <div className="flex flex-col gap-1 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-app flex items-center gap-2 text-2xl font-bold">
            <ShieldAlert className="text-primary" />
            Giám sát Sự cố & Rủi ro IoT (AI Alerts)
          </h1>
          <p className="text-app-muted text-sm mt-0.5">
            Phát hiện bất thường điện nước tự động theo thời gian thực kết hợp Rule Engine & Isolation Forest AI
          </p>
        </div>
      </div>

      {/* KPI Summary Cards */}
      <IotIncidentSummary summary={summary} />

      {/* Incident Table */}
      <IotIncidentTable
        incidents={incidents}
        totalItems={totalItems}
        currentPage={currentPage}
        pageSize={pageSize}
        onPageChange={setCurrentPage}
        onPageSizeChange={setPageSize}
        roomCode={roomCode}
        onRoomCodeChange={setRoomCode}
        status={status}
        onStatusChange={setStatus}
        severity={severity}
        onSeverityChange={setSeverity}
        dataSource={dataSource}
        onDataSourceChange={setDataSource}
        onRefresh={() => void loadIncidents()}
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
