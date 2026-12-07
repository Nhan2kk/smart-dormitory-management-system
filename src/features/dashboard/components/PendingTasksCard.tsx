import {
  ArrowLeftRight,
  ChevronRight,
  FileClock,
  LogOut,
  Wrench,
  type LucideIcon,
} from 'lucide-react'
import { useTranslation } from 'react-i18next'
import { Link } from 'react-router'
import { ROUTE_PATHS } from '../../../app/router/route.constants'
import type { AdminDashboardPendingTask, AdminDashboardPendingTaskId } from '../../../common/types'
import { DashboardCard } from './DashboardCard'

const BADGE: Record<AdminDashboardPendingTaskId, string> = {
  roomTransfers: 'soft-danger',
  roomCheckouts: 'soft-danger',
  maintenance: 'soft-warning',
  expiringRecords: 'soft-warning',
}

const TASKS: Record<AdminDashboardPendingTaskId, { icon: LucideIcon; to: string }> = {
  roomTransfers: { icon: ArrowLeftRight, to: ROUTE_PATHS.roomTransferRequests },
  roomCheckouts: { icon: LogOut, to: ROUTE_PATHS.roomCheckoutRequests },
  maintenance: { icon: Wrench, to: ROUTE_PATHS.supportMaintenanceRequests },
  expiringRecords: { icon: FileClock, to: ROUTE_PATHS.records },
}

type PendingTasksCardProps = {
  tasks: AdminDashboardPendingTask[]
  className?: string
}

/** Số việc tồn đọng theo từng loại; mỗi dòng dẫn sang trang xử lý tương ứng. */
export function PendingTasksCard({ tasks, className }: PendingTasksCardProps) {
  const { t } = useTranslation()

  return (
    <DashboardCard
      title={t('dashboard.admin.pendingTasks.title')}
      className={className}
    >
      <ul className="divide-app-border app-scrollbar -mr-1 flex h-full flex-col divide-y overflow-y-auto pr-1">
        {tasks.map((task) => {
          const { icon: Icon, to } = TASKS[task.id]
          return (
            <li key={task.id} className="flex-1">
              <Link
                to={to}
                className="hover:bg-surface-muted group flex h-full items-center gap-3 rounded-xl px-2 py-1"
              >
                <span className="text-app-muted group-hover:text-primary grid h-8 w-8 shrink-0 place-items-center rounded-lg">
                  <Icon size={18} strokeWidth={1.8} />
                </span>
                <span className="text-app min-w-0 flex-1 truncate text-[13px]">
                  {t(`dashboard.admin.pendingTasks.items.${task.id}`)}
                </span>
                <span
                  className={`min-w-9 rounded-full px-2 py-0.5 text-center text-[13px] font-semibold ${task.count > 0 ? BADGE[task.id] : 'bg-surface-muted text-app-muted'}`}
                >
                  {task.count}
                </span>
                <ChevronRight
                  size={16}
                  className="text-app-muted shrink-0 transition-transform group-hover:translate-x-0.5"
                />
              </Link>
            </li>
          )
        })}
      </ul>
    </DashboardCard>
  )
}
