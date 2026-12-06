import { CalendarClock, ChevronDown, ChevronUp, Megaphone } from 'lucide-react'
import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { formatMonths, formatYmd } from '../../../common/utils/stayTerm'
import type { StudentCampaignOption, StudentCampaignState } from '../../../common/types'
import { cohortLabel } from '../../registration-campaigns/utils/cohort'
import { formatDateTime } from '../../../common/utils/date'

type Campaign = NonNullable<StudentCampaignState['campaign']>

function useDateTime() {
  return (value: string | null) => formatDateTime(value)
}

/**
 * Đợt đang chọn để đăng ký. Khi có nhiều đợt song song mà sinh viên đều đăng ký được, hiện các nút
 * chọn đợt; kèm số lượt còn lại của khóa và số chỗ còn lại theo tòa.
 */
export function CampaignBanner({
  campaign,
  option,
  options = [],
  onSelect,
}: {
  campaign: Campaign
  option?: StudentCampaignOption | null
  options?: StudentCampaignOption[]
  onSelect?: (campaignId: string) => void
}) {
  const { t } = useTranslation()
  const [expanded, setExpanded] = useState(false)
  const dateTime = useDateTime()
  return (
    <section className="border-app-border bg-surface shrink-0 rounded-xl border text-[13px]">
      {options.length > 1 && (
        <div className="border-app-border flex flex-wrap items-center gap-2 border-b px-4 py-2.5">
          <span className="text-app-muted">{t('dormRegistration.campaign.choose')}</span>
          {options.map((item) => (
            <button
              key={item.campaign.id}
              type="button"
              onClick={() => onSelect?.(item.campaign.id)}
              className={`${item.campaign.id === campaign.id ? 'bg-primary text-on-primary' : 'border-app-border text-app interactive-muted border'} rounded-full px-3 py-1 font-semibold`}
            >
              {item.campaign.name}
            </button>
          ))}
        </div>
      )}
      <button
        type="button"
        onClick={() => setExpanded((value) => !value)}
        className="flex w-full items-center gap-2 px-4 py-2.5 text-left"
        aria-expanded={expanded}
      >
        <Megaphone size={16} className="text-primary shrink-0" />
        <span className="text-app min-w-0 flex-1 truncate font-semibold">
          {campaign.name}
          <span className="text-app-muted ml-2 font-normal">
            {t('dormRegistration.campaign.until', {
              date: dateTime(option?.audience?.registrationEnd ?? campaign.registrationEnd),
            })}
          </span>
          {campaign.stayStartDate && campaign.stayEndDate && (
            <span className="soft-success status-badge ml-2">
              {t('dormRegistration.stayTerm.term', {
                start: formatYmd(campaign.stayStartDate),
                end: formatYmd(campaign.stayEndDate),
                months: formatMonths(campaign.stayMonths),
              })}
            </span>
          )}
          {option?.audience && option.cohortRemaining !== null && (
            <span className="soft-primary status-badge ml-2">
              {t('dormRegistration.campaign.cohortRemaining', {
                cohort: cohortLabel(option.audience.audienceCode, t),
                remaining: option.cohortRemaining,
                quota: option.audience.quota ?? option.totalRemaining,
              })}
            </span>
          )}
        </span>
        <span className="text-primary flex shrink-0 items-center gap-1 font-medium">
          {t(expanded ? 'dormRegistration.campaign.hide' : 'dormRegistration.campaign.show')}
          {expanded ? <ChevronUp size={15} /> : <ChevronDown size={15} />}
        </span>
      </button>
      {expanded && (
        <div className="border-app-border app-scrollbar max-h-56 space-y-3 overflow-y-auto border-t p-4">
          <div className="app-scrollbar overflow-x-auto">
            <table className="w-full min-w-[640px] border-collapse">
              <thead className="table-head text-app-muted">
                <tr>
                  {(campaign.stayStartDate
                    ? ['audience', 'registration']
                    : ['audience', 'registration', 'checkIn']
                  ).map((key) => (
                    <th key={key} className="px-3 py-2 font-semibold">
                      {t(`dormRegistration.campaign.${key}`)}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {campaign.audiences.map((audience) => (
                  <tr key={audience.audienceCode}>
                    <td className="text-app px-3 py-2">{cohortLabel(audience.audienceCode, t)}</td>
                    <td className="text-app px-3 py-2 text-center">
                      {dateTime(audience.registrationStart)} – {dateTime(audience.registrationEnd)}
                    </td>
                    {!campaign.stayStartDate && (
                      <td className="text-app px-3 py-2 text-center">
                        {dateTime(audience.checkInStart)} – {dateTime(audience.checkInEnd)}
                      </td>
                    )}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          {option && option.buildings.length > 0 && (
            <p className="text-app">
              <span className="font-semibold">
                {t('dormRegistration.campaign.buildingRemaining')}:{' '}
              </span>
              {option.buildings
                .map(
                  (item) => `${item.buildingName} (${item.remaining ?? '∞'}/${item.quota ?? '∞'})`,
                )
                .join(', ')}
            </p>
          )}
          {campaign.checkInInstructions && (
            <p className="text-app">
              <span className="font-semibold">{t('dormRegistration.campaign.instructions')}: </span>
              {campaign.checkInInstructions}
            </p>
          )}
        </div>
      )}
    </section>
  )
}

export function CampaignUnavailable({ state }: { state: StudentCampaignState }) {
  const { t, i18n } = useTranslation()
  const locale = i18n.resolvedLanguage === 'en' ? 'en-US' : 'vi-VN'
  const date = (value: string) =>
    new Intl.DateTimeFormat(locale, { timeZone: 'Asia/Ho_Chi_Minh' }).format(new Date(value))
  const campaign = state.campaign
  const message =
    state.state === 'UPCOMING' && campaign
      ? t('dormRegistration.campaign.upcoming', {
          start: date(campaign.registrationStart),
          end: date(campaign.registrationEnd),
        })
      : state.state === 'NONE'
        ? t('dormRegistration.campaign.none')
        : (state.message ?? '')
  return (
    <div className="border-app-border bg-surface grid min-h-0 flex-1 place-items-center rounded-xl border p-8">
      <div className="max-w-md text-center">
        <span className="bg-surface-muted text-primary mx-auto grid h-14 w-14 place-items-center rounded-full">
          <CalendarClock size={26} />
        </span>
        <h2 className="text-app mt-4 text-lg font-semibold">
          {t(
            state.state === 'NOT_ELIGIBLE'
              ? 'dormRegistration.campaign.notEligibleTitle'
              : 'dormRegistration.campaign.unavailableTitle',
          )}
        </h2>
        <p className="text-app-muted mt-2">{message}</p>
      </div>
    </div>
  )
}
