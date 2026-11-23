/*eslint-disable */
import { Cpu, X } from 'lucide-react'
import { useEffect, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { useAppStore } from '../../../app/store'
import { Button } from '../../../common/components'
import type { IotDevice, IotDeviceFormInput } from '../../../common/types/iot-device.type'

interface IotDeviceModalProps {
  open: boolean
  device: IotDevice | null
  onClose: () => void
  onSave: (data: IotDeviceFormInput) => Promise<void>
  saving?: boolean
}

export function IotDeviceModal({
  open,
  device,
  onClose,
  onSave,
  saving = false,
}: IotDeviceModalProps) {
  const { t } = useTranslation()
  const { notify } = useAppStore()

  const [form, setForm] = useState<IotDeviceFormInput>({
    deviceId: '',
    name: '',
    type: 'ENERGY_WATER_METER',
    roomCode: '',
    buildingCode: 'A',
    floor: 1,
    ipAddress: '',
    macAddress: '',
    firmwareVersion: 'v1.2.0',
    notes: '',
  })

  useEffect(() => {
    if (device) {
      setForm({
        deviceId: device.deviceId,
        name: device.name,
        type: device.type || 'ENERGY_WATER_METER',
        roomCode: device.roomCode || '',
        buildingCode: device.buildingCode || 'A',
        floor: device.floor || 1,
        ipAddress: device.ipAddress || '',
        macAddress: device.macAddress || '',
        firmwareVersion: device.firmwareVersion || 'v1.2.0',
        status: device.status,
        notes: device.notes || '',
      })
    } else {
      setForm({
        deviceId: `ESP32_IOT_${Math.floor(10 + Math.random() * 90)}`,
        name: '',
        type: 'ENERGY_WATER_METER',
        roomCode: '',
        buildingCode: 'A',
        floor: 1,
        ipAddress: '192.168.1.',
        macAddress: '',
        firmwareVersion: 'v1.2.0',
        notes: '',
      })
    }
  }, [device, open])

  useEffect(() => {
    if (!open) return
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && !saving) onClose()
    }
    window.addEventListener('keydown', handleKeyDown)
    return () => window.removeEventListener('keydown', handleKeyDown)
  }, [open, onClose, saving])

  if (!open) return null

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!form.deviceId.trim()) {
      notify('Vui lòng nhập mã thiết bị (Device ID)', 'error')
      return
    }
    if (!form.name.trim()) {
      notify('Vui lòng nhập tên thiết bị', 'error')
      return
    }
    await onSave(form)
  }

  return (
    <div
      className="mobile-overlay fixed inset-0 z-[80] grid place-items-center overflow-y-auto p-4 sm:p-6"
      onMouseDown={onClose}
    >
      <section
        role="dialog"
        aria-modal="true"
        onMouseDown={(e) => e.stopPropagation()}
        className="border-app-border bg-surface flex w-full max-w-lg flex-col overflow-hidden rounded-2xl border shadow-2xl"
      >
        {/* Header */}
        <header className="border-app-border flex shrink-0 items-center justify-between border-b px-6 py-4">
          <div className="flex items-center gap-3">
            <span className="bg-primary/10 text-primary grid h-10 w-10 place-items-center rounded-xl">
              <Cpu size={20} />
            </span>
            <div>
              <h2 className="text-app text-base font-bold">
                {device ? t('iotDevices.modal.editTitle') : t('iotDevices.modal.addTitle')}
              </h2>
              <p className="text-app-muted text-xs">{t('iotDevices.modal.subtitle')}</p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            disabled={saving}
            className="text-app-muted interactive-muted rounded-lg p-2"
            aria-label="Đóng"
          >
            <X size={18} />
          </button>
        </header>

        {/* Form Body */}
        <form onSubmit={handleSubmit} className="p-6 space-y-4">
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="text-app block text-xs font-semibold mb-1">
                {t('iotDevices.modal.deviceId')} <span className="text-danger">*</span>
              </label>
              <input
                type="text"
                required
                disabled={Boolean(device)}
                value={form.deviceId}
                onChange={(e) => setForm({ ...form, deviceId: e.target.value })}
                placeholder="ESP32_IOT_01"
                className="border-app-border bg-surface text-app w-full h-[var(--control-height)] rounded-[var(--control-radius)] border px-3 text-xs outline-none focus:border-primary font-mono disabled:opacity-60"
              />
            </div>
            <div>
              <label className="text-app block text-xs font-semibold mb-1">
                {t('iotDevices.modal.name')} <span className="text-danger">*</span>
              </label>
              <input
                type="text"
                required
                value={form.name}
                onChange={(e) => setForm({ ...form, name: e.target.value })}
                placeholder="Bộ đo P.ROOM_01"
                className="border-app-border bg-surface text-app w-full h-[var(--control-height)] rounded-[var(--control-radius)] border px-3 text-xs outline-none focus:border-primary"
              />
            </div>
          </div>

          <div className="grid grid-cols-3 gap-3">
            <div>
              <label className="text-app block text-xs font-semibold mb-1">
                {t('iotDevices.modal.roomCode')}
              </label>
              <input
                type="text"
                value={form.roomCode || ''}
                onChange={(e) => setForm({ ...form, roomCode: e.target.value.toUpperCase() })}
                placeholder="ROOM_01"
                className="border-app-border bg-surface text-app w-full h-[var(--control-height)] rounded-[var(--control-radius)] border px-3 text-xs outline-none focus:border-primary font-mono"
              />
            </div>
            <div>
              <label className="text-app block text-xs font-semibold mb-1">
                {t('iotDevices.modal.buildingCode')}
              </label>
              <select
                value={form.buildingCode || 'A'}
                onChange={(e) => setForm({ ...form, buildingCode: e.target.value })}
                className="border-app-border bg-surface text-app w-full h-[var(--control-height)] rounded-[var(--control-radius)] border px-3 text-xs outline-none focus:border-primary"
              >
                <option value="A">Tòa A</option>
                <option value="B">Tòa B</option>
                <option value="C">Tòa C</option>
                <option value="D">Tòa D</option>
              </select>
            </div>
            <div>
              <label className="text-app block text-xs font-semibold mb-1">
                {t('iotDevices.modal.floor')}
              </label>
              <input
                type="number"
                min={1}
                max={20}
                value={form.floor || 1}
                onChange={(e) => setForm({ ...form, floor: Number(e.target.value) })}
                className="border-app-border bg-surface text-app w-full h-[var(--control-height)] rounded-[var(--control-radius)] border px-3 text-xs outline-none focus:border-primary"
              />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="text-app block text-xs font-semibold mb-1">
                {t('iotDevices.modal.ipAddress')}
              </label>
              <input
                type="text"
                value={form.ipAddress || ''}
                onChange={(e) => setForm({ ...form, ipAddress: e.target.value })}
                placeholder="192.168.1.101"
                className="border-app-border bg-surface text-app w-full h-[var(--control-height)] rounded-[var(--control-radius)] border px-3 text-xs outline-none focus:border-primary font-mono"
              />
            </div>
            <div>
              <label className="text-app block text-xs font-semibold mb-1">
                {t('iotDevices.modal.macAddress')}
              </label>
              <input
                type="text"
                value={form.macAddress || ''}
                onChange={(e) => setForm({ ...form, macAddress: e.target.value })}
                placeholder="24:6F:28:XX:YY:ZZ"
                className="border-app-border bg-surface text-app w-full h-[var(--control-height)] rounded-[var(--control-radius)] border px-3 text-xs outline-none focus:border-primary font-mono"
              />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="text-app block text-xs font-semibold mb-1">
                {t('iotDevices.modal.type')}
              </label>
              <select
                value={form.type || 'ENERGY_WATER_METER'}
                onChange={(e) => setForm({ ...form, type: e.target.value })}
                className="border-app-border bg-surface text-app w-full h-[var(--control-height)] rounded-[var(--control-radius)] border px-3 text-xs outline-none focus:border-primary"
              >
                <option value="ENERGY_WATER_METER">Đo Điện & Nước (Combo)</option>
                <option value="ELECTRICITY_METER">Chỉ đo Điện (PZEM-004T)</option>
                <option value="WATER_METER">Chỉ đo Nước (YF-S201)</option>
              </select>
            </div>
            <div>
              <label className="text-app block text-xs font-semibold mb-1">
                {t('iotDevices.modal.firmwareVersion')}
              </label>
              <input
                type="text"
                value={form.firmwareVersion || ''}
                onChange={(e) => setForm({ ...form, firmwareVersion: e.target.value })}
                placeholder="v1.2.0"
                className="border-app-border bg-surface text-app w-full h-[var(--control-height)] rounded-[var(--control-radius)] border px-3 text-xs outline-none focus:border-primary font-mono"
              />
            </div>
          </div>

          <div>
            <label className="text-app block text-xs font-semibold mb-1">
              {t('iotDevices.modal.notes')}
            </label>
            <textarea
              rows={2}
              value={form.notes || ''}
              onChange={(e) => setForm({ ...form, notes: e.target.value })}
              placeholder="Ghi chú vị trí lắp đặt..."
              className="border-app-border bg-surface text-app w-full rounded-lg border px-3 py-2 text-xs outline-none focus:border-primary resize-none"
            />
          </div>

          {/* Footer buttons */}
          <div className="flex justify-end gap-2 pt-3 border-t border-app-border">
            <Button variant="secondary" type="button" onClick={onClose} disabled={saving}>
              {t('common.cancel')}
            </Button>
            <Button variant="primary" type="submit" disabled={saving}>
              {saving ? t('common.saving') : t('common.save')}
            </Button>
          </div>
        </form>
      </section>
    </div>
  )
}
