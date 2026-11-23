import { Plus, Trash2, X } from 'lucide-react'
import { useEffect, useRef, useState, type FormEvent } from 'react'
import { useTranslation } from 'react-i18next'
import { useAppStore } from '../../../app/store'
import { Button } from '../../../common/components'
import { DetailDialog } from '../../../common/components/DetailDialog'
import { registrationCampaignApi } from '../api/registration-campaign.api'

export function CampaignReminderSettings({ onClose }: { onClose: () => void }) {
  const { t } = useTranslation()
  const { notify } = useAppStore()
  const [days, setDays] = useState<string[]>([])
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [loadError, setLoadError] = useState(false)
  const [retry, setRetry] = useState(0)
  const [savedDays, setSavedDays] = useState<string[]>([])
  const [showErrors, setShowErrors] = useState(false)
  const inputs = useRef<(HTMLInputElement | null)[]>([])
  const focusLast = useRef(false)
  const key = 'registrationCampaign.reminderSettings'

  useEffect(() => {
    let active = true
    registrationCampaignApi
      .reminderConfiguration()
      .then((result) => {
        if (!active) return
        const values = result.daysBefore.map(String)
        setDays(values)
        setSavedDays(values)
        setLoadError(false)
      })
      .catch(() => {
        if (active) setLoadError(true)
      })
      .finally(() => {
        if (active) setLoading(false)
      })
    return () => {
      active = false
    }
  }, [retry])

  useEffect(() => {
    if (!focusLast.current) return
    focusLast.current = false
    inputs.current[days.length - 1]?.focus()
  }, [days.length])

  const numbers = days.map(Number)
  // Empty rows only show an error after a save attempt, so a freshly added row isn't red.
  const rowErrors = days.map((day, index) => {
    if (day.trim() === '') return showErrors ? t(`${key}.requiredDay`) : ''
    if (!Number.isInteger(numbers[index]) || numbers[index] < 1) return t(`${key}.invalidDays`)
    if (numbers.indexOf(numbers[index]) !== index) return t(`${key}.duplicateDays`)
    return ''
  })
  const hasError = days.some(
    (day, index) =>
      day.trim() === '' ||
      !Number.isInteger(numbers[index]) ||
      numbers[index] < 1 ||
      numbers.indexOf(numbers[index]) !== index,
  )
  const changed = JSON.stringify(days) !== JSON.stringify(savedDays)

  const save = async (event: FormEvent) => {
    event.preventDefault()
    if (saving || loading || loadError || !days.length || days.length > 10) return
    if (hasError) {
      setShowErrors(true)
      return
    }
    setSaving(true)
    try {
      const result = await registrationCampaignApi.saveReminderConfiguration(numbers)
      const values = result.daysBefore.map(String)
      setDays(values)
      setSavedDays(values)
      notify(t(`${key}.saved`), 'success')
      onClose()
    } catch (cause) {
      notify(cause instanceof Error ? cause.message : t(`${key}.saveError`), 'error')
    } finally {
      setSaving(false)
    }
  }

  return (
    <DetailDialog title={t(`${key}.title`)} onClose={onClose}>
      <section className="border-app-border bg-surface flex max-h-[90vh] w-full max-w-xl flex-col overflow-hidden rounded-xl border shadow-2xl">
        <div className="border-app-border flex items-start justify-between gap-3 border-b px-5 py-4">
          <div>
            <h2 className="text-app text-[18px] font-semibold">{t(`${key}.title`)}</h2>
            <p className="text-app-muted mt-1">{t(`${key}.description`)}</p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="text-app-muted interactive-muted shrink-0 rounded-lg p-2"
            aria-label={t('common.close')}
          >
            <X size={18} />
          </button>
        </div>
        {loading ? (
          <p className="text-app-muted p-5" role="status">
            {t(`${key}.loading`)}
          </p>
        ) : loadError ? (
          <div className="flex items-center gap-3 p-5" role="alert">
            <p className="text-danger">{t(`${key}.loadError`)}</p>
            <Button
              variant="secondary"
              onClick={() => {
                setLoading(true)
                setRetry((value) => value + 1)
              }}
            >
              {t(`${key}.retry`)}
            </Button>
          </div>
        ) : (
          <form
            onSubmit={(event) => void save(event)}
            noValidate
            className="flex min-h-0 flex-1 flex-col"
          >
            <fieldset
              disabled={saving}
              className="app-scrollbar min-h-0 flex-1 overflow-y-auto p-5"
            >
              <div className="border-app-border overflow-hidden rounded-lg border">
                <table className="w-full text-left">
                  <thead className="table-head text-app-muted">
                    <tr>
                      <th scope="col" className="w-20 px-4 py-3 text-center">
                        {t(`${key}.milestone`)}
                      </th>
                      <th scope="col" className="px-4 py-3">
                        {t(`${key}.daysBefore`)}
                      </th>
                      <th scope="col" className="w-14 px-2 py-3" />
                    </tr>
                  </thead>
                  <tbody>
                    {days.map((day, index) => {
                      const rowError = rowErrors[index]
                      const errorId = `campaign-reminder-error-${index}`
                      return (
                        <tr key={index} className="border-app-border border-t align-top">
                          <th
                            scope="row"
                            className="text-app-muted px-4 py-3 text-center font-medium"
                          >
                            <span className="inline-flex h-10 items-center">{index + 1}</span>
                          </th>
                          <td className="px-4 py-3">
                            <div className="flex items-center gap-2">
                              <input
                                ref={(element) => {
                                  inputs.current[index] = element
                                }}
                                type="text"
                                inputMode="numeric"
                                maxLength={4}
                                value={day}
                                aria-label={t(`${key}.inputLabel`, { number: index + 1 })}
                                aria-invalid={!!rowError}
                                aria-describedby={rowError ? errorId : undefined}
                                onChange={(event) => {
                                  const value = event.target.value.replace(/\D/g, '')
                                  setDays((current) =>
                                    current.map((item, i) => (i === index ? value : item)),
                                  )
                                }}
                                className={`bg-surface text-app w-28 h-[var(--control-height)] rounded-[var(--control-radius)] border px-3 text-right tabular-nums ${rowError ? 'border-danger' : 'border-app-border'}`}
                              />
                              <span className="text-app-muted">{t(`${key}.days`)}</span>
                            </div>
                            {rowError && (
                              <p id={errorId} className="text-danger mt-1 text-sm">
                                {rowError}
                              </p>
                            )}
                          </td>
                          <td className="px-2 py-3 text-center">
                            <button
                              type="button"
                              disabled={days.length === 1}
                              onClick={() =>
                                setDays((current) => current.filter((_, i) => i !== index))
                              }
                              aria-label={t(`${key}.removeLabel`, { number: index + 1 })}
                              title={t(`${key}.removeLabel`, { number: index + 1 })}
                              className="text-app-muted hover:text-danger hover:bg-danger/10 inline-flex h-10 w-10 items-center justify-center rounded-lg disabled:cursor-not-allowed disabled:opacity-40 disabled:hover:bg-transparent"
                            >
                              <Trash2 size={16} />
                            </button>
                          </td>
                        </tr>
                      )
                    })}
                  </tbody>
                </table>
                <div className="border-app-border flex items-center justify-between gap-3 border-t px-4 py-2">
                  <button
                    type="button"
                    disabled={days.length >= 10}
                    onClick={() => {
                      focusLast.current = true
                      setDays((current) => [...current, ''])
                    }}
                    className="text-primary hover:bg-surface-muted inline-flex items-center gap-2 rounded-lg px-2 py-1.5 font-medium disabled:cursor-not-allowed disabled:opacity-40"
                  >
                    <Plus size={16} />
                    {t(`${key}.add`)}
                  </button>
                  <span className="text-app-muted text-sm">
                    {t(`${key}.count`, { count: days.length })}
                  </span>
                </div>
              </div>
            </fieldset>
            <div className="border-app-border flex shrink-0 justify-end gap-3 border-t px-5 py-4">
              <Button type="button" variant="secondary" onClick={onClose}>
                {t('common.cancel')}
              </Button>
              <Button type="submit" disabled={saving || !changed}>
                {t(`${key}.${saving ? 'saving' : 'save'}`)}
              </Button>
            </div>
          </form>
        )}
      </section>
    </DetailDialog>
  )
}
