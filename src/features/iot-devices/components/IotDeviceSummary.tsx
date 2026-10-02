import { AlertTriangle, Cpu, Radio, Wifi, WifiOff } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import type { IotDeviceSummary as IotDeviceSummaryType } from '../../../common/types/iot-device.type'

interface IotDeviceSummaryProps {
  summary: IotDeviceSummaryType
  locale?: string
}

export function IotDeviceSummary({ summary }: IotDeviceSummaryProps) {
  const { t } = useTranslation()

  const cards = [
    {
      title: t('iotDevices.summary.totalDevices'),
      value: summary.totalDevices,
      icon: Cpu,
      tone: 'text-primary bg-primary/10 border-primary/20',
      badgeColor: 'text-primary',
    },
    {
      title: t('iotDevices.summary.onlineDevices'),
      value: summary.onlineDevices,
      icon: Wifi,
      tone: 'text-emerald-500 bg-emerald-500/10 border-emerald-500/20',
      badgeColor: 'text-emerald-500',
    },
    {
      title: t('iotDevices.summary.offlineDevices'),
      value: summary.offlineDevices,
      icon: WifiOff,
      tone: 'text-rose-500 bg-rose-500/10 border-rose-500/20',
      badgeColor: 'text-rose-500',
    },
    {
      title: t('iotDevices.summary.warningDevices'),
      value: summary.warningDevices,
      icon: AlertTriangle,
      tone: 'text-amber-500 bg-amber-500/10 border-amber-500/20',
      badgeColor: 'text-amber-500',
    },
  ]

  return (
    <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
      {cards.map((card, index) => {
        const Icon = card.icon
        return (
          <div
            key={index}
            className="border-app-border mb-2 bg-surface flex flex-col justify-between rounded-xl border p-4 shadow-sm transition-all hover:border-primary/30"
          >
            <div className="flex items-center justify-between">
              <span className="text-app-muted text-xs font-medium">{card.title}</span>
              <span className={`grid h-8 w-8 place-items-center rounded-lg border ${card.tone}`}>
                <Icon size={16} />
              </span>
            </div>
            <div className="mt-3 flex items-baseline justify-between">
              <span className="text-app text-2xl font-bold">{card.value}</span>
              <span className="text-app-muted text-xs flex items-center gap-1">
                <Radio size={12} className={card.badgeColor} />
                <span>ESP32</span>
              </span>
            </div>
          </div>
        )
      })}
    </div>
  )
}
