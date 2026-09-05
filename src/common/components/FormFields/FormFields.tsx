import { useTranslation } from 'react-i18next'
import type { RoomTransferPlace } from '../../types'
import { Dropdown } from '../Dropdown'

export function ReadOnlyField({ label, value }: { label: string; value: string }) {
  return (
    <div>
      <span className="text-app-muted mb-1 block">{label}</span>
      <div className="border-app-border bg-surface-muted text-app rounded-lg border p-2.5 font-medium">
        {value}
      </div>
    </div>
  )
}

export function SelectField({
  label,
  value,
  onChange,
  options,
  translate = false,
}: {
  label: string
  value: string
  onChange: (value: string) => void
  options: string[]
  translate?: boolean
}) {
  const { t } = useTranslation()
  return (
    <label>
      <span className="text-app mb-1 block">{label}</span>
      <Dropdown
        value={value}
        onChange={onChange}
        options={options.map((option) => ({
          value: option,
          label: translate ? t(`studentRequests.options.${option}`) : option,
        }))}
      />
    </label>
  )
}

export function DescriptionField({
  label,
  value,
  onChange,
}: {
  label: string
  value: string
  onChange: (value: string) => void
}) {
  const { t } = useTranslation()
  return (
    <label className="block">
      <span className="text-app mb-1 block font-semibold">{label} *</span>
      <textarea
        required
        maxLength={500}
        rows={4}
        value={value}
        onChange={(event) => onChange(event.target.value)}
        placeholder={t('studentRequests.form.descriptionPlaceholder')}
        className="border-app-border bg-surface-muted text-app focus-token w-full resize-none rounded-lg border p-3"
      />
      <span className="text-app-muted mt-1 block text-right">{value.length}/500</span>
    </label>
  )
}

export function CurrentLocationFields({ location }: { location: RoomTransferPlace }) {
  const { t } = useTranslation()
  return (
    <div>
      <h3 className="text-app mb-2 text-sm font-semibold">
        {t('studentRequests.form.currentInfo')}
      </h3>
      <div className="grid grid-cols-3 gap-3">
        <ReadOnlyField label={t('studentRequests.form.building')} value={location.building} />
        <ReadOnlyField label={t('studentRequests.form.room')} value={location.room} />
        <ReadOnlyField label={t('studentRequests.form.bed')} value={location.bed} />
      </div>
    </div>
  )
}
