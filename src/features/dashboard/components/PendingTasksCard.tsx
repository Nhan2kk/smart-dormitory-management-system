import {
  ArrowLeftRight,
  ChevronRight,
  ClipboardCheck,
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

const TASKS: Record<AdminDashboardPendingTaskId, { icon: LucideIcon; to: string }> = {
  registrations: { icon: ClipboardCheck, to: ROUTE_PATHS.registrationApplications },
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
    <DashboardCard title={t('dashboard.admin.pendingTasks.title')} className={className}>
      <ul className="flex h-full flex-col justify-between gap-1">
        {tasks.map((task) => {
          const { icon: Icon, to } = TASKS[task.id]
          return (
            <li key={task.id}>
              <Link
                to={to}
                className="hover:bg-surface-muted group flex items-center gap-3 rounded-xl px-2 py-1.5"
              >
                <span className="bg-surface-muted text-primary group-hover:bg-surface grid h-8 w-8 shrink-0 place-items-center rounded-lg">
                  <Icon size={16} />
                </span>
                <span className="text-app min-w-0 flex-1 truncate text-[13px]">
                  {t(`dashboard.admin.pendingTasks.items.${task.id}`)}
                </span>
                <span
                  className={`min-w-8 rounded-full px-2 py-0.5 text-center text-[13px] font-semibold ${task.count > 0 ? 'soft-warning' : 'text-app-muted'}`}
                >
                  {task.count}
                </span>
                <ChevronRight size={16} className="text-app-muted shrink-0" />
              </Link>
            </li>
          )
        })}
      </ul>
    </DashboardCard>
  )
}
