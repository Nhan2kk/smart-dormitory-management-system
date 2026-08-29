import { Briefcase, Check, Laptop } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import type { DormBed, DormRoom } from '../../../common/types'

interface BedLayoutPanelProps {
  room: DormRoom | null
  selectedBed: DormBed | null
  onSelectBed: (bed: DormBed) => void
}

function SingleBedCard({
  bed,
  isSelected,
  onClick,
}: {
  bed: DormBed
  isSelected: boolean
  onClick: () => void
}) {
  const isAvail = bed.status === 'available'
  const isOcc = bed.status === 'occupied'
  const isMaintenance = bed.status === 'maintenance'

  const borderColor = isSelected
    ? 'border-primary ring-2 ring-primary ring-offset-1'
    : isAvail
      ? 'border-emerald-300 hover:border-emerald-500 hover:shadow-md cursor-pointer'
      : isOcc
        ? 'border-rose-300 opacity-70 cursor-not-allowed'
        : 'border-slate-300 opacity-50 cursor-not-allowed'

  const bgColor = isSelected
    ? 'bg-primary/10'
    : isAvail
      ? 'bg-emerald-50/50'
      : isOcc
        ? 'bg-rose-50/50'
        : 'bg-slate-50/50'

  const headerBg = isSelected
    ? 'bg-primary/20 border-primary/30'
    : isAvail
      ? 'bg-emerald-100/50 border-emerald-200'
      : isOcc
        ? 'bg-rose-100/50 border-rose-200'
        : 'bg-slate-100 border-slate-200'

  const textColor = isSelected
    ? 'text-primary font-bold'
    : isAvail
      ? 'text-emerald-700 font-bold'
      : isOcc
        ? 'text-rose-700 font-bold'
        : 'text-slate-500 font-bold'

  return (
    <button
      type="button"
      disabled={!isAvail}
      onClick={onClick}
      className={`relative flex h-40 w-[72px] flex-col items-center justify-between overflow-hidden rounded-md border-2 transition-all ${borderColor} ${bgColor}`}
    >
      <div className={`flex h-8 w-full items-center justify-center border-b ${headerBg}`}>
        <span className="text-xs">{isOcc ? '👤' : isMaintenance ? '🔧' : '🛏️'}</span>
      </div>
      <div className="flex flex-1 items-center justify-center">
        <span className={`text-xl ${textColor}`}>{bed.code}</span>
      </div>
      <div
        className={`flex h-8 w-full items-center justify-center gap-1.5 border-t ${headerBg} text-slate-500`}
      >
        <Briefcase size={12} strokeWidth={2.5} />
        <Laptop size={12} strokeWidth={2.5} />
      </div>
      {isSelected && (
        <div className="absolute right-1 top-1">
          <div className="flex h-4 w-4 items-center justify-center rounded-full bg-primary text-white">
            <Check size={10} strokeWidth={3} />
          </div>
        </div>
      )}
    </button>
  )
}

function BunkHalf({
  bed,
  label,
  isSelected,
  onClick,
}: {
  bed: DormBed
  label: string
  isSelected: boolean
  onClick: () => void
}) {
  const isAvail = bed.status === 'available'
  const isOcc = bed.status === 'occupied'

  const bgColor = isSelected
    ? 'bg-primary/10'
    : isAvail
      ? 'bg-sky-50/50 hover:bg-sky-100'
      : isOcc
        ? 'bg-rose-50/50'
        : 'bg-slate-100/80'

  const textColor = isSelected
    ? 'text-primary'
    : isAvail
      ? 'text-sky-700'
      : isOcc
        ? 'text-rose-700'
        : 'text-slate-500'

  const labelColor = isSelected
    ? 'text-primary'
    : isAvail
      ? 'text-sky-500'
      : isOcc
        ? 'text-rose-500'
        : 'text-slate-400'

  const outline = isSelected ? 'ring-2 ring-inset ring-primary z-10' : ''

  return (
    <button
      type="button"
      disabled={!isAvail}
      onClick={onClick}
      className={`relative flex flex-1 flex-col items-center justify-between p-1.5 transition-all ${bgColor} ${outline} ${
        isAvail ? 'cursor-pointer' : 'cursor-not-allowed opacity-80'
      }`}
    >
      <span className={`text-[9px] font-bold uppercase tracking-wider ${labelColor}`}>
        {label}
      </span>
      <span className={`text-xl font-black ${textColor}`}>{bed.code}</span>
      {label === 'Tầng 2' ? (
        <span className="text-[10px]">{isOcc ? '👤' : '🛏️'}</span>
      ) : (
        <div className="flex gap-1 text-slate-400">
          <Briefcase size={10} strokeWidth={2.5} />
          <Laptop size={10} strokeWidth={2.5} />
        </div>
      )}
      {isSelected && (
        <div className="absolute right-1 top-1">
          <div className="flex h-3 w-3 items-center justify-center rounded-full bg-primary text-white">
            <Check size={8} strokeWidth={3} />
          </div>
        </div>
      )}
    </button>
  )
}

function BunkBedCard({
  bed1,
  bed2,
  selectedBed,
  onSelectBed,
}: {
  bed1: DormBed
  bed2: DormBed
  selectedBed: DormBed | null
  onSelectBed: (bed: DormBed) => void
}) {
  return (
    <div className="flex h-56 w-[88px] flex-col overflow-hidden rounded-md border-2 border-slate-300 bg-slate-50 shadow-sm transition-all hover:shadow-md">
      {/* Top bed (bed2) */}
      <div className="flex flex-1 border-b-2 border-slate-300">
        <BunkHalf
          bed={bed2}
          label="Tầng 2"
          isSelected={selectedBed?.id === bed2.id}
          onClick={() => onSelectBed(bed2)}
        />
      </div>
      {/* Bottom bed (bed1) */}
      <div className="flex flex-1">
        <BunkHalf
          bed={bed1}
          label="Tầng 1"
          isSelected={selectedBed?.id === bed1.id}
          onClick={() => onSelectBed(bed1)}
        />
      </div>
    </div>
  )
}

export function BedLayoutPanel({ room, selectedBed, onSelectBed }: BedLayoutPanelProps) {
  const { t } = useTranslation()

  if (!room) {
    return (
      <div className="flex flex-1 flex-col items-center justify-center rounded-lg border border-dashed border-app-border bg-surface-muted p-8 text-center text-app-muted">
        <span className="mb-2 text-4xl opacity-40">🏢</span>
        <p className="text-sm">{t('dormRegistration.selectRoomFirst')}</p>
      </div>
    )
  }

  const isBunk = room.hasBunkBeds
  const bedChunks = isBunk
    ? room.beds.reduce(
        (result, item, index) => {
          const chunkIndex = Math.floor(index / 2)
          if (!result[chunkIndex]) result[chunkIndex] = []
          result[chunkIndex].push(item)
          return result
        },
        [] as DormBed[][],
      )
    : room.beds.map((b) => [b])

  return (
    <div className="flex min-h-0 flex-1 flex-col rounded-lg border border-sky/20 bg-surface px-4 pb-4 pt-5 shadow-sm">
      {/* Header */}
      <div className="mb-4 flex shrink-0 items-center justify-between">
        <h3 className="text-app text-base font-bold">
          {t('dormRegistration.selectBed')} - {t('dormRegistration.room')} {room.code}
        </h3>
      </div>

      {/* Bed layout matching RoomsPage */}
      <div className="app-scrollbar flex min-h-0 flex-1 flex-col overflow-y-auto rounded-xl border border-slate-200 bg-slate-50 p-4">
        <div className="relative w-full border-2 border-slate-700 bg-white p-4 pb-14 shadow-inner">
          {/* Door arc at bottom center */}
          <div
            className="absolute bottom-0 left-1/2 -ml-8 h-12 w-12 rounded-tl-full border-l-2 border-t-2 border-slate-700 bg-slate-50/50"
            style={{ marginBottom: '-2px' }}
          />

          {/* Beds grid */}
          <div className="grid grid-cols-2 gap-4 justify-items-center">
            {bedChunks.map((chunk) => {
              if (chunk.length === 1) {
                const bed = chunk[0]
                return (
                  <SingleBedCard
                    key={bed.id}
                    bed={bed}
                    isSelected={selectedBed?.id === bed.id}
                    onClick={() => onSelectBed(bed)}
                  />
                )
              }

              // Assuming bunk beds come in pairs where index 0 is bottom and index 1 is top
              // Or we can sort them by bunkLevel if it exists
              const [bed1, bed2] = chunk.sort((a, b) => (a.bunkLevel || 1) - (b.bunkLevel || 2))
              return (
                <BunkBedCard
                  key={bed1.id}
                  bed1={bed1}
                  bed2={bed2}
                  selectedBed={selectedBed}
                  onSelectBed={onSelectBed}
                />
              )
            })}
          </div>
        </div>
      </div>

      {/* Legend */}
      <div className="mt-4 flex flex-wrap items-center justify-center gap-x-6 gap-y-2">
        <div className="flex items-center gap-2">
          <div className="h-4 w-4 rounded-sm border border-emerald-300 bg-emerald-50" />
          <span className="text-xs text-slate-500">{t('dormRegistration.bedLegend.available')}</span>
        </div>
        <div className="flex items-center gap-2">
          <div className="h-4 w-4 rounded-sm border border-rose-300 bg-rose-50" />
          <span className="text-xs text-slate-500">{t('dormRegistration.bedLegend.occupied')}</span>
        </div>
        <div className="flex items-center gap-2">
          <div className="h-4 w-4 rounded-sm border border-slate-300 bg-slate-50" />
          <span className="text-xs text-slate-500">{t('dormRegistration.bedLegend.maintenance')}</span>
        </div>
      </div>
    </div>
  )
}
