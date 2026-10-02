import { AlertOctagon, CheckCircle2, Clock, Cpu, ShieldAlert, Sparkles } from 'lucide-react'
import type { IotIncidentSummaryData } from '../../../common/types/iot-incident.type'

interface IotIncidentSummaryProps {
  summary: IotIncidentSummaryData
}

export function IotIncidentSummary({ summary }: IotIncidentSummaryProps) {
  const cards = [
    {
      title: 'Tổng sự cố',
      value: summary.totalIncidents,
      icon: ShieldAlert,
      tone: 'text-primary bg-primary/10 border-primary/20',
      description: 'Ghi nhận trên toàn hệ thống',
    },
    {
      title: 'Đang mở (Chưa xử lý)',
      value: summary.openIncidents,
      icon: AlertOctagon,
      tone: 'text-rose-500 bg-rose-500/10 border-rose-500/20',
      description: `${summary.criticalDangerIncidents} sự cố mức NGUY HIỂM`,
    },
    {
      title: 'Đang xử lý (ACK)',
      value: summary.acknowledgedIncidents,
      icon: Clock,
      tone: 'text-amber-500 bg-amber-500/10 border-amber-500/20',
      description: 'Nhân viên đã tiếp nhận',
    },
    {
      title: 'Đã giải quyết',
      value: summary.resolvedIncidents,
      icon: CheckCircle2,
      tone: 'text-emerald-500 bg-emerald-500/10 border-emerald-500/20',
      description: 'Đã khắc phục hoàn tất',
    },
    {
      title: 'Thiết bị thật (A101)',
      value: summary.realIncidents,
      icon: Cpu,
      tone: 'text-cyan-500 bg-cyan-500/10 border-cyan-500/20',
      description: 'Dữ liệu từ phần cứng thật',
    },
    {
      title: 'Mô phỏng (Fleet)',
      value: summary.simulatedIncidents,
      icon: Sparkles,
      tone: 'text-indigo-500 bg-indigo-500/10 border-indigo-500/20',
      description: 'Dữ liệu synthetic testbed',
    },
  ]

  return (
    <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6">
      {cards.map((card, index) => {
        const Icon = card.icon
        return (
          <div
            key={index}
            className="border-app-border mb-2 bg-surface flex flex-col justify-between rounded-xl border p-4 shadow-sm transition-all hover:border-primary/30"
          >
            <div className="flex items-center justify-between">
              <span className="text-app-muted text-xs font-medium truncate">{card.title}</span>
              <span className={`grid h-8 w-8 shrink-0 place-items-center rounded-lg border ${card.tone}`}>
                <Icon size={16} />
              </span>
            </div>
            <div className="mt-3">
              <div className="text-app text-2xl font-bold">{card.value}</div>
              <div className="text-app-muted mt-1 text-[11px] truncate">{card.description}</div>
            </div>
          </div>
        )
      })}
    </div>
  )
}
