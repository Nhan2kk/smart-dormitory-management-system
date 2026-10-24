import { BedSingle, Clock3, DoorOpen, Timer, UserRound, Wrench } from 'lucide-react'
import { useEffect, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { formatYmd } from '../../../common/utils/stayTerm'
import type { BedStatus, DormBed, DormRoom } from '../../../common/types'

interface BedLayoutPanelProps {
  room: DormRoom | null
  selectedBed: DormBed | null
  /** Mốc hết giữ giường đang chọn (ISO); có thì hiện đồng hồ đếm ngược. */
  holdDeadline?: string | null
  onSelectBed: (bed: DormBed) => void
  onUnavailableBed: (status: Exclude<BedStatus, 'available'>) => void
}

function HoldCountdown({ deadline }: { deadline: string }) {
  const { t } = useTranslation()
  const [now, setNow] = useState(() => Date.now())
  useEffect(() => {
    const timer = window.setInterval(() => setNow(Date.now()), 1000)
    return () => window.clearInterval(timer)
  }, [])
  const seconds = Math.max(0, Math.floor((new Date(deadline).getTime() - now) / 1000))
  const time = `${String(Math.floor(seconds / 60)).padStart(2, '0')}:${String(seconds % 60).padStart(2, '0')}`
  return (
    <p
      role="timer"
      className={`mt-3 flex shrink-0 items-center gap-2 rounded-md px-3 py-2 text-[13px] font-semibold ${
        seconds <= 60 ? 'soft-warning' : 'soft-primary'
      }`}
    >
      <Timer size={16} className="shrink-0" />
      {t('dormRegistration.holdCountdown', { time })}
    </p>
  )
}

const BED_STYLES = {
  available: 'border-success bg-surface text-success hover:bg-surface-muted',
  occupied: 'border-danger bg-surface-muted text-danger',
  maintenance: 'border-app-border bg-surface-muted text-app-muted',
  reserved: 'border-warning bg-surface-muted text-warning',
} as const

const BED_ICONS = {
  available: BedSingle,
  occupied: UserRound,
  maintenance: Wrench,
  reserved: Clock3,
} as const

function groupBeds(room: DormRoom): DormBed[][] {
  if (!room.hasBunkBeds) return room.beds.map((bed) => [bed])

  return room.beds.reduce<DormBed[][]>((groups, bed, index) => {
    const groupIndex = Math.floor(index / 2)
    if (!groups[groupIndex]) groups[groupIndex] = []
    groups[groupIndex].push(bed)
    return groups
  }, [])
}

function BedPosition({
  bed,
  selected,
  levelLabel,
  onSelect,
}: {
  bed: DormBed
  selected: boolean
  levelLabel?: string
  onSelect: (bed: DormBed) => void
}) {
  const { t } = useTranslation()
  const Icon = BED_ICONS[bed.status]

  return (
    <button
      type="button"
      role="radio"
      aria-checked={selected}
      onClick={() => onSelect(bed)}
      className={`relative flex min-h-14 w-full items-center gap-2.5 px-3 py-2 text-left transition ${
        selected ? 'bg-primary text-on-primary' : BED_STYLES[bed.status]
      } ${bed.status !== 'available' ? 'cursor-not-allowed' : ''}`}
    >
      <Icon size={18} className="shrink-0" />
      <span className="min-w-0 flex-1">
        {levelLabel && <span className="block text-[13px] opacity-75">{levelLabel}</span>}
        <span className="block truncate text-sm font-semibold">
          {t('dormRegistration.summary.bed')} {bed.code}
        </span>
        {bed.availableFrom && (
          <span className="block truncate text-xs opacity-80">
            {t('dormRegistration.stayTerm.availableFrom', { date: formatYmd(bed.availableFrom) })}
          </span>
        )}
      </span>
      <span
        className={`grid h-4 w-4 shrink-0 place-items-center rounded-full border ${
          selected ? 'border-on-primary' : 'border-current'
        }`}
      >
        {selected && <span className="bg-on-primary h-2 w-2 rounded-full" />}
      </span>
    </button>
  )
}

export function BedLayoutPanel({
  room,
  selectedBed,
  holdDeadline = null,
  onSelectBed,
  onUnavailableBed,
}: BedLayoutPanelProps) {
  const { t } = useTranslation()

  if (!room) {
    return (
      <div className="border-app-border bg-surface-muted text-app-muted flex flex-col items-center justify-center rounded-lg border border-dashed p-8 text-center xl:flex-1">
        <DoorOpen className="mb-3 opacity-50" size={34} />
        <p className="text-[13px]">{t('dormRegistration.selectRoomFirst')}</p>
      </div>
    )
  }

  const bedGroups = groupBeds(room)
  const handleBedClick = (bed: DormBed) => {
    if (bed.status === 'available') onSelectBed(bed)
    else onUnavailableBed(bed.status)
  }

  return (
    <div className="border-app-border bg-surface flex flex-col rounded-lg border p-4 shadow-sm xl:min-h-0 xl:flex-1">
      <div className="flex shrink-0 items-center justify-between gap-3">
        <h3 className="text-app text-sm font-semibold">
          {t('dormRegistration.selectBed')} - {t('dormRegistration.room')} {room.code}
        </h3>
        <span className="soft-primary rounded-md px-2.5 py-1 text-[13px] font-semibold">
          {t('dormRegistration.roomCapacity', { count: room.capacity })}
        </span>
      </div>

      {holdDeadline && selectedBed && <HoldCountdown key={holdDeadline} deadline={holdDeadline} />}

      <div className="border-app-border bg-surface-muted mt-4 flex flex-col rounded-xl border-2 xl:min-h-0 xl:flex-1 xl:overflow-hidden">
        <div className="app-scrollbar overflow-y-auto p-4 xl:min-h-0 xl:flex-1">
          <div role="radiogroup" className="grid grid-cols-2 gap-3">
            {bedGroups.map((beds, index) => {
              const sortedBeds = [...beds].sort(
                (first, second) => (second.bunkLevel ?? 1) - (first.bunkLevel ?? 1),
              )
              return (
                <section
                  key={beds.map((bed) => bed.id).join('-')}
                  className="border-app-border bg-surface overflow-hidden rounded-lg border shadow-sm"
                >
                  <div className="border-app-border text-app-muted border-b px-3 py-1.5 text-[13px] font-semibold">
                    {t('dormRegistration.bedCluster', { number: index + 1 })}
                  </div>
                  <div className="divide-app-border divide-y">
                    {sortedBeds.map((bed) => (
                      <BedPosition
                        key={bed.id}
                        bed={bed}
                        selected={selectedBed?.id === bed.id}
                        levelLabel={
                          room.hasBunkBeds
                            ? t(
                                bed.bunkLevel === 2
                                  ? 'dormRegistration.bunkLevel2'
                                  : 'dormRegistration.bunkLevel1',
                              )
                            : undefined
                        }
                        onSelect={handleBedClick}
                      />
                    ))}
                  </div>
                </section>
              )
            })}
          </div>
        </div>

        <div className="border-app-border bg-surface flex shrink-0 items-center justify-center gap-2 border-t py-2">
          <DoorOpen className="text-app-muted" size={20} />
          <span className="text-app-muted text-[13px]">{t('dormRegistration.roomEntrance')}</span>
        </div>
      </div>

      <div className="mt-3 flex shrink-0 flex-wrap items-center justify-center gap-x-5 gap-y-2">
        {(['available', 'occupied', 'reserved', 'maintenance'] as const).map((status) => (
          <div key={status} className="text-app-muted flex items-center gap-2 text-[13px]">
            <span className={`h-3.5 w-3.5 rounded border ${BED_STYLES[status]}`} />
            <span>{t(`dormRegistration.bedLegend.${status}`)}</span>
          </div>
        ))}
      </div>
    </div>
  )
}
