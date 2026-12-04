import { useEffect, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { useAppStore } from '../../../app/store'
import { Dropdown, ReadOnlyField } from '../../../common/components'
import {
  FormDialog,
  FormField,
  formInputClass,
} from '../../../common/components/FormDialog/FormDialog'
import { formatVnd } from '../../../common/components/SepayPayment'
import { getErrorMessage } from '../../../common/services/interceptor'
import type { DeskCampaign, DeskRoomOptions, RegistrationRecord } from '../../../common/types'
import { formatMonths, formatYmd } from '../../../common/utils/stayTerm'
import { localizeSystemText } from '../../../common/utils/system-text'
import { deskRegistrationApi } from '../api/desk-registration.api'

type Props = {
  onClose: () => void
  onRegistered: (registration: RegistrationRecord) => void
}

/** Đăng ký hộ sinh viên khi đợt đã đóng: nhập mã sinh viên để tìm giường trống, rồi chọn phòng và giường. */
export function DeskRegistrationDialog({ onClose, onRegistered }: Props) {
  const { t } = useTranslation()
  const { notify } = useAppStore()
  const [campaigns, setCampaigns] = useState<DeskCampaign[]>([])
  const [campaignId, setCampaignId] = useState('')
  const [studentCode, setStudentCode] = useState('')
  /** null khi chưa tìm, hoặc khi mã sinh viên/đợt vừa đổi nên phải tìm lại. */
  const [options, setOptions] = useState<DeskRoomOptions | null>(null)
  const [roomId, setRoomId] = useState('')
  const [bedId, setBedId] = useState('')
  const [busy, setBusy] = useState(false)
  const room = options?.rooms.find((item) => item.id === roomId)

  useEffect(() => {
    let active = true
    deskRegistrationApi
      .campaigns()
      .then((items) => {
        if (!active) return
        setCampaigns(items)
        setCampaignId(items[0]?.id ?? '')
        if (items.length === 0) notify(t('registrationApplications.desk.noCampaign'), 'warning')
      })
      .catch((error) => {
        if (active) notify(localizeSystemText(getErrorMessage(error), t), 'error')
      })
    return () => {
      active = false
    }
  }, [notify, t])

  const showOptions = (next: DeskRoomOptions | null) => {
    setOptions(next)
    setRoomId('')
    setBedId('')
  }

  const findRooms = async () => {
    const found = await deskRegistrationApi.rooms(studentCode.trim(), campaignId)
    showOptions(found)
    if (found.rooms.length === 0) notify(t('registrationApplications.desk.noBed'), 'warning')
  }

  const register = async () =>
    onRegistered(
      await deskRegistrationApi.register({ studentCode: studentCode.trim(), campaignId, bedId }),
    )

  const submit = async () => {
    if (!campaignId || !studentCode.trim()) {
      notify(t('registrationApplications.desk.studentRequired'), 'error')
      return
    }
    if (options && !bedId) {
      notify(t('registrationApplications.desk.bedRequired'), 'error')
      return
    }
    setBusy(true)
    try {
      await (options ? register() : findRooms())
    } catch (error) {
      // Giường có thể vừa bị người khác đặt: tìm lại để danh sách luôn đúng.
      showOptions(null)
      notify(localizeSystemText(getErrorMessage(error), t), 'error')
    } finally {
      setBusy(false)
    }
  }

  return (
    <FormDialog
      title={t('registrationApplications.desk.title')}
      onClose={onClose}
      onSubmit={() => void submit()}
      submitLabel={t(`registrationApplications.desk.${options ? 'register' : 'findBeds'}`)}
      saving={busy}
      note={t('registrationApplications.desk.note')}
      columns={2}
    >
      <FormField label={t('registrationApplications.campaign')} required full>
        <Dropdown
          value={campaignId}
          onChange={(value) => {
            setCampaignId(value)
            showOptions(null)
          }}
          placeholder={t('registrationApplications.desk.chooseCampaign')}
          options={campaigns.map((item) => ({
            value: item.id,
            label: `${item.code} · ${item.name} (${formatYmd(item.stayStartDate)} – ${formatYmd(item.stayEndDate)})`,
          }))}
        />
      </FormField>
      <FormField label={t('registrationApplications.studentCode')} required full>
        <input
          autoFocus
          maxLength={30}
          value={studentCode}
          onChange={(event) => {
            setStudentCode(event.target.value)
            showOptions(null)
          }}
          className={formInputClass}
        />
      </FormField>

      {options && (
        <>
          <ReadOnlyField
            label={t('registrationApplications.studentName')}
            value={options.student.fullName}
          />
          <ReadOnlyField
            label={t('registrationApplications.desk.classAndFaculty')}
            value={
              [options.student.className, options.student.faculty].filter(Boolean).join(' · ') ||
              '—'
            }
          />
          <FormField label={t('roomUtility.room')} required>
            <Dropdown
              value={roomId}
              onChange={(value) => {
                setRoomId(value)
                setBedId('')
              }}
              placeholder={t('registrationApplications.desk.chooseRoom')}
              options={options.rooms.map((item) => ({
                value: item.id,
                label: `${item.code} · ${item.buildingName} · ${item.floorName}`,
              }))}
            />
          </FormField>
          <FormField label={t('registrationApplications.bed')} required>
            <Dropdown
              value={bedId}
              onChange={setBedId}
              placeholder={t('registrationApplications.desk.chooseBed')}
              options={(room?.beds ?? []).map((bed) => ({
                value: bed.id,
                label: bed.availableFrom
                  ? t('registrationApplications.desk.bedAvailableFrom', {
                      bed: bed.code,
                      date: formatYmd(bed.availableFrom),
                    })
                  : bed.code,
              }))}
            />
          </FormField>
          {room && (
            <p className="text-app col-span-full text-[13px]">
              {t('registrationApplications.desk.total', {
                months: formatMonths(room.billedMonths),
              })}{' '}
              <strong className="text-primary tabular-nums">{formatVnd(room.totalAmount)}</strong>
            </p>
          )}
        </>
      )}
    </FormDialog>
  )
}
