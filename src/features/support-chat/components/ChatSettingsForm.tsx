import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { useAppStore } from '../../../app/store'
import type { ChatSettings } from '../../../common/types'
import { supportChatApi } from '../api/support-chat.api'
export function ChatSettingsForm({ initial }: { initial: ChatSettings }) {
  const { t } = useTranslation()
  const { notify } = useAppStore()
  const [settings, setSettings] = useState(initial)
  const [busy, setBusy] = useState(false)
  const patch = (value: Partial<ChatSettings>) => setSettings((s) => ({ ...s, ...value }))
  return (
    <form
      className="bg-surface border-app-border space-y-4 rounded-xl border p-4"
      onSubmit={async (e) => {
        e.preventDefault()
        setBusy(true)
        try {
          setSettings(await supportChatApi.saveSettings(settings))
          notify(t('supportChat.saved'), 'success')
        } catch (error) {
          notify(error instanceof Error ? error.message : String(error), 'error')
        } finally {
          setBusy(false)
        }
      }}
    >
      {(
        ['greeting', 'emergencyHotline', 'emergencyNote', 'offHoursMessage', 'timezone'] as const
      ).map((key) => (
        <label key={key} className="block text-sm">
          {t(`supportChat.${key === 'emergencyHotline' ? 'hotline' : key}`)}
          <input
            className="support-input mt-1 w-full"
            required={key !== 'emergencyHotline'}
            maxLength={key === 'emergencyHotline' ? 100 : key === 'emergencyNote' ? 1000 : 2000}
            value={settings[key]}
            onChange={(e) => patch({ [key]: e.target.value })}
          />
        </label>
      ))}
      <div className="grid gap-3 sm:grid-cols-2">
        {(['slowResponseMinutes', 'autoCloseHours'] as const).map((key) => (
          <label key={key} className="block text-sm">
            {t(`supportChat.${key === 'slowResponseMinutes' ? 'slowMinutes' : key}`)}
            <input
              className="support-input mt-1 w-full"
              type="number"
              min={1}
              max={key === 'slowResponseMinutes' ? 1440 : 8760}
              required
              value={settings[key]}
              onChange={(e) => patch({ [key]: Number(e.target.value) })}
            />
          </label>
        ))}
      </div>
      <fieldset>
        <legend className="mb-2 text-sm font-semibold">{t('supportChat.workingHours')}</legend>
        <div className="space-y-2">
          {settings.workingHours.map((h, index) => (
            <div key={index} className="flex flex-wrap items-center gap-2">
              <label className="text-xs">
                {t('supportChat.day')}
                <input
                  className="support-input ml-2 w-16"
                  type="number"
                  min={1}
                  max={7}
                  value={h.dayOfWeek}
                  onChange={(e) =>
                    patch({
                      workingHours: settings.workingHours.map((row, i) =>
                        i === index ? { ...row, dayOfWeek: Number(e.target.value) } : row,
                      ),
                    })
                  }
                />
              </label>
              <input
                aria-label={t('supportChat.start')}
                type="time"
                className="support-input"
                value={h.start.slice(0, 5)}
                required
                onChange={(e) =>
                  patch({
                    workingHours: settings.workingHours.map((row, i) =>
                      i === index ? { ...row, start: e.target.value } : row,
                    ),
                  })
                }
              />
              <input
                aria-label={t('supportChat.end')}
                type="time"
                className="support-input"
                value={h.end.slice(0, 5)}
                required
                onChange={(e) =>
                  patch({
                    workingHours: settings.workingHours.map((row, i) =>
                      i === index ? { ...row, end: e.target.value } : row,
                    ),
                  })
                }
              />
              <button
                className="support-button"
                type="button"
                onClick={() =>
                  patch({ workingHours: settings.workingHours.filter((_, i) => i !== index) })
                }
              >
                {t('supportChat.delete')}
              </button>
            </div>
          ))}
        </div>
        <button
          type="button"
          className="support-button mt-2"
          onClick={() =>
            patch({
              workingHours: [
                ...settings.workingHours,
                { dayOfWeek: 1, start: '07:30', end: '11:30' },
              ],
            })
          }
        >
          {t('supportChat.add')}
        </button>
      </fieldset>
      <button disabled={busy} className="support-button bg-primary text-on-primary" type="submit">
        {t('supportChat.save')}
      </button>
    </form>
  )
}
