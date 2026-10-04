import { AlertTriangle, Cpu, Wifi, WifiOff } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import { StatCard, StatCardGrid } from '../../../common/components'
import type { IotDeviceSummary as IotDeviceSummaryType } from '../../../common/types/iot-device.type'

interface IotDeviceSummaryProps {
  summary: IotDeviceSummaryType
  locale?: string
}

export function IotDeviceSummary({ summary }: IotDeviceSummaryProps) {
  const { t } = useTranslation()

  return (
    <StatCardGrid count={4}>
      <StatCard
        tone="blue"
        icon={Cpu}
        label={t('iotDevices.summary.totalDevices')}
        value={summary.totalDevices}
      />
      <StatCard
        tone="green"
        icon={Wifi}
        label={t('iotDevices.summary.onlineDevices')}
        value={summary.onlineDevices}
      />
      <StatCard
        tone="red"
        icon={WifiOff}
        label={t('iotDevices.summary.offlineDevices')}
        value={summary.offlineDevices}
      />
      <StatCard
        tone="orange"
        icon={AlertTriangle}
        label={t('iotDevices.summary.warningDevices')}
        value={summary.warningDevices}
      />
    </StatCardGrid>
  )
}
