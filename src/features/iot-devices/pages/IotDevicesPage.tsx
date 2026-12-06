import { ExportButton } from '../../../common/components/ExportButton/ExportButton'
import { useReportExportSource } from '../../../common/hooks/useReportExportSource'
/*eslint-disable */
import { useCallback, useEffect, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { useAppStore } from '../../../app/store'
import { Plus } from 'lucide-react'
import {
  Button,
  ConfirmDialog,
  PageSkeleton,
  RefreshButton,
  SkeletonPageHeader,
  SkeletonStatCards,
  SkeletonTablePanel,
} from '../../../common/components'
import type {
  IotDevice,
  IotDeviceFormInput,
  IotDeviceSummary as IotDeviceSummaryType,
} from '../../../common/types/iot-device.type'
import { iotDeviceApi } from '../api/iot-device.api'
import { IotDeviceModal } from '../components/IotDeviceModal'
import { IotDeviceSummary } from '../components/IotDeviceSummary'
import { IotDeviceTable } from '../components/IotDeviceTable'
import type { DataTableSort } from '../../../common/types'
import { sortQuery } from '../../../common/utils/search-body'
import { useFirstLoad } from '../../../common/hooks/useFirstLoad'
import { useKeywordFromUrl } from '../../../common/hooks/useKeywordFromUrl'

export function IotDevicesPage() {
  const { t, i18n } = useTranslation()
  const { notify } = useAppStore()
  const locale = i18n.resolvedLanguage === 'en' ? 'en-US' : 'vi-VN'

  const [devices, setDevices] = useState<IotDevice[]>([])
  const [totalItems, setTotalItems] = useState(0)
  const [currentPage, setCurrentPage] = useState(0)
  const [pageSize, setPageSize] = useState(10)
  const [sort, setSort] = useState<DataTableSort>(null)
  const [keyword, setKeyword] = useState('')
  const [building, setBuilding] = useState('all')
  const [status, setStatus] = useState('all')
  useKeywordFromUrl((value) => {
    setKeyword(value)
    setCurrentPage(0)
  })
  const [loading, setLoading] = useState(false)

  const [summary, setSummary] = useState<IotDeviceSummaryType>({
    totalDevices: 0,
    onlineDevices: 0,
    offlineDevices: 0,
    warningDevices: 0,
  })

  // Modal create / edit state
  const [modalOpen, setModalOpen] = useState(false)
  const [selectedDevice, setSelectedDevice] = useState<IotDevice | null>(null)
  const [saving, setSaving] = useState(false)

  // Confirm delete dialog state
  const [deleteConfirmOpen, setDeleteConfirmOpen] = useState(false)
  const [deviceToDelete, setDeviceToDelete] = useState<IotDevice | null>(null)
  const [deleting, setDeleting] = useState(false)

  useReportExportSource('iot-devices.list', (page) =>
    iotDeviceApi.getDevices({
      page,
      size: 100,
      keyword: keyword.trim() || undefined,
      buildingCode: building === 'all' ? undefined : building,
      status: status === 'all' ? undefined : status,
    }),
  )

  const loadData = useCallback(async () => {
    setLoading(true)
    try {
      const [devRes, sumRes] = await Promise.all([
        iotDeviceApi.getDevices({
          page: currentPage,
          size: pageSize,
          keyword: keyword.trim() || undefined,
          buildingCode: building === 'all' ? undefined : building,
          status: status === 'all' ? undefined : status,
          ...sortQuery(sort),
        }),
        iotDeviceApi.getSummary(),
      ])

      setDevices(devRes.content)
      setTotalItems(devRes.totalElements)
      setSummary(sumRes)
    } catch {
      notify(t('common.unknownError'), 'error')
    } finally {
      setLoading(false)
    }
  }, [currentPage, pageSize, keyword, building, status, sort, notify, t])

  useEffect(() => {
    void loadData()
  }, [loadData])

  const handleAdd = () => {
    setSelectedDevice(null)
    setModalOpen(true)
  }

  const handleEdit = (dev: IotDevice) => {
    setSelectedDevice(dev)
    setModalOpen(true)
  }

  const handleSave = async (data: IotDeviceFormInput) => {
    setSaving(true)
    try {
      if (selectedDevice) {
        await iotDeviceApi.updateDevice(selectedDevice.id, data)
        notify(t('iotDevices.messages.updateSuccess'), 'success')
      } else {
        await iotDeviceApi.createDevice(data)
        notify(t('iotDevices.messages.createSuccess'), 'success')
      }
      setModalOpen(false)
      void loadData()
    } catch (err: any) {
      notify(err?.message || t('common.unknownError'), 'error')
    } finally {
      setSaving(false)
    }
  }

  const handleDeletePrompt = (dev: IotDevice) => {
    setDeviceToDelete(dev)
    setDeleteConfirmOpen(true)
  }

  const handleConfirmDelete = async () => {
    if (!deviceToDelete) return
    setDeleting(true)
    try {
      await iotDeviceApi.deleteDevice(deviceToDelete.id)
      notify(t('iotDevices.messages.deleteSuccess'), 'success')
      setDeleteConfirmOpen(false)
      setDeviceToDelete(null)
      void loadData()
    } catch (err: any) {
      notify(err?.message || t('common.unknownError'), 'error')
    } finally {
      setDeleting(false)
    }
  }

  const handlePing = async (dev: IotDevice) => {
    try {
      const updated = await iotDeviceApi.pingDevice(dev.deviceId)
      notify(t('iotDevices.messages.pingSuccess', { id: dev.deviceId }), 'success')
      setDevices((prev) => prev.map((d) => (d.deviceId === updated.deviceId ? updated : d)))
    } catch {
      notify(t('iotDevices.messages.pingFailed', { id: dev.deviceId }), 'error')
    }
  }

  // Lần tải đầu đã xong; trước đó cả trang là khung chờ.
  const ready = useFirstLoad(loading)
  if (!ready)
    return (
      <PageSkeleton className="flex min-h-full flex-col gap-3 text-[13px] xl:h-full xl:min-h-0 xl:overflow-hidden">
        <SkeletonPageHeader title={t('iotDevices.title')} actions={['w-28']} className="h-14" />
        <SkeletonStatCards count={4} />
        <SkeletonTablePanel toolbar columns={8} className="xl:flex-1" />
      </PageSkeleton>
    )

  return (
    <section className="flex min-h-full flex-col gap-3 text-[13px] xl:h-full xl:min-h-0 xl:overflow-hidden">
      <header className="flex shrink-0 h-14 items-center justify-between gap-3">
        <h1 className="text-app flex items-center gap-2 text-[22px] font-semibold">
          {t('iotDevices.title')}
        </h1>
        <div className="flex items-center gap-2">
          <Button
            variant="primary"
            onClick={handleAdd}
            className="flex items-center gap-1.5 font-semibold"
          >
            <Plus size={15} aria-hidden="true" />
            {t('iotDevices.addDevice')}
          </Button>
          <ExportButton tableId="iot-devices.list" disabled={loading} />
          <RefreshButton onClick={() => void loadData()} loading={loading} />
        </div>
      </header>

      {/* Summary Cards */}
      <IotDeviceSummary summary={summary} locale={locale} />

      {/* Device Table */}
      <IotDeviceTable
        devices={devices}
        totalItems={totalItems}
        currentPage={currentPage}
        pageSize={pageSize}
        onPageChange={setCurrentPage}
        onPageSizeChange={(size) => {
          setPageSize(size)
          setCurrentPage(0)
        }}
        sort={sort}
        onSortChange={(next) => {
          setSort(next)
          setCurrentPage(0)
        }}
        keyword={keyword}
        onKeywordChange={(kw) => {
          setKeyword(kw)
          setCurrentPage(0)
        }}
        building={building}
        onBuildingChange={(b) => {
          setBuilding(b)
          setCurrentPage(0)
        }}
        status={status}
        onStatusChange={(s) => {
          setStatus(s)
          setCurrentPage(0)
        }}
        onEdit={handleEdit}
        onDelete={handleDeletePrompt}
        onPing={handlePing}
        locale={locale}
      />

      {/* Modal Add/Edit */}
      <IotDeviceModal
        open={modalOpen}
        device={selectedDevice}
        onClose={() => setModalOpen(false)}
        onSave={handleSave}
        saving={saving}
      />

      {/* Confirm Delete */}
      <ConfirmDialog
        open={deleteConfirmOpen}
        tone="danger"
        title={t('iotDevices.confirmDelete.title')}
        message={t('iotDevices.confirmDelete.message', {
          id: deviceToDelete?.deviceId || '',
          name: deviceToDelete?.name || '',
        })}
        confirmLabel={t('common.delete')}
        cancelLabel={t('common.cancel')}
        onConfirm={handleConfirmDelete}
        onCancel={() => {
          setDeleteConfirmOpen(false)
          setDeviceToDelete(null)
        }}
        loading={deleting}
      />
    </section>
  )
}
export default IotDevicesPage
