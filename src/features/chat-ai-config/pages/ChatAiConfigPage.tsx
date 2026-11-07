import {
  Bot,
  Check,
  GripVertical,
  Info,
  Loader2,
  Pencil,
  Plus,
  RefreshCw,
  RotateCcw,
  Save,
  Send,
  Trash2,
} from 'lucide-react'
import { useEffect, useMemo, useRef, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { useAppStore } from '../../../app/store'
import {
  Button,
  PageSkeleton,
  SkeletonList,
  SkeletonPageHeader,
  SkeletonPanel,
  RefreshButton,
} from '../../../common/components'
import { getErrorMessage } from '../../../common/services/interceptor'
import type { ChatAiConfiguration } from '../../../common/types'
import { MOCK_CHAT_AI_CONFIGURATION } from '../../../mocks/chat-ai-config.mock'
import { sendQuestionToChatAi } from '../../chat-ai/api/chat-ai.api'
import { useChatAiConfiguration } from '../hooks/useChatAiConfiguration'

type ChatMessage = { id: number; role: 'user' | 'assistant'; content: string }

const createLocalizedDefaultConfiguration = (welcomeMessage: string, fallbackMessage: string) => ({
  ...MOCK_CHAT_AI_CONFIGURATION,
  welcomeMessage,
  fallbackMessage,
  dataSources: MOCK_CHAT_AI_CONFIGURATION.dataSources.map((source) => ({ ...source })),
  quickQuestions: MOCK_CHAT_AI_CONFIGURATION.quickQuestions.map((question) => ({ ...question })),
})

export function ChatAiConfigPage() {
  const { t } = useTranslation()
  const { notify } = useAppStore()
  const {
    reloadConfiguration,
    configuration,
    setConfiguration,
    updateConfigurationField,
    persistCurrentConfiguration,
    restoreConfigurationDefaults,
    isLoadingConfiguration,
    isSavingConfiguration,
    configurationLoadError,
  } = useChatAiConfiguration(
    createLocalizedDefaultConfiguration(
      t('chatAi.defaults.welcome'),
      t('chatAi.defaults.fallback'),
    ),
  )
  const [draftQuestion, setDraftQuestion] = useState('')
  const [editingId, setEditingId] = useState<string | null>(null)
  const [previewInput, setPreviewInput] = useState('')
  const [messages, setMessages] = useState<ChatMessage[]>([])
  const [previewConversationId, setPreviewConversationId] = useState<string | null>(null)
  const [isSendingPreview, setIsSendingPreview] = useState(false)
  const nextId = useRef(1)

  useEffect(() => {
    if (configurationLoadError) notify(getErrorMessage(configurationLoadError), 'error')
  }, [configurationLoadError, notify])

  const questionTexts = useMemo(
    () => configuration.quickQuestions.map((question) => t(question.textKey)),
    [configuration.quickQuestions, t],
  )

  const sendPreview = async (question = previewInput) => {
    const value = question.trim()
    if (!value || isSendingPreview) return
    const userMessageId = nextId.current++
    setMessages((current) => [...current, { id: userMessageId, role: 'user', content: value }])
    setPreviewInput('')
    setIsSendingPreview(true)
    try {
      const response = await sendQuestionToChatAi(value, previewConversationId)
      setPreviewConversationId(response.conversationId)
      setMessages((current) => [
        ...current,
        { id: nextId.current++, role: 'assistant', content: response.answer },
      ])
    } catch (error) {
      notify(getErrorMessage(error), 'error')
    } finally {
      setIsSendingPreview(false)
    }
  }

  const handleRestoreDefaultConfiguration = async () => {
    try {
      await restoreConfigurationDefaults()
      setDraftQuestion('')
      setEditingId(null)
      setMessages([])
      notify(t('chatAi.messages.restored'), 'success')
    } catch (error) {
      notify(getErrorMessage(error), 'error')
    }
  }

  const handleSaveConfiguration = async () => {
    try {
      await persistCurrentConfiguration()
      notify(t('chatAi.messages.saved'), 'success')
    } catch (error) {
      notify(getErrorMessage(error), 'error')
    }
  }

  const addQuestion = () => {
    const value = draftQuestion.trim()
    if (!value) return
    setConfiguration((current) => ({
      ...current,
      quickQuestions: [
        ...current.quickQuestions,
        { id: `custom-${nextId.current++}`, textKey: value },
      ],
    }))
    setDraftQuestion('')
  }

  if (isLoadingConfiguration) {
    return (
      <PageSkeleton className="app-scrollbar flex h-full min-h-0 flex-col gap-3 overflow-y-auto text-[13px] xl:overflow-hidden">
        <SkeletonPageHeader title={t('chatAi.title')} className="h-14" />
        <div className="grid min-h-0 shrink-0 gap-3 xl:flex-1 xl:grid-cols-[minmax(560px,1.18fr)_minmax(400px,0.82fr)]">
          <div className="flex min-h-0 flex-col gap-3 xl:overflow-hidden">
            <SkeletonPanel lines={3} className="shrink-0" />
            <SkeletonPanel lines={3} className="shrink-0" />
            <SkeletonPanel form lines={2} className="shrink-0" />
          </div>
          <SkeletonList items={5} className="min-h-[420px] xl:min-h-0" />
        </div>
      </PageSkeleton>
    )
  }

  return (
    <div className="app-scrollbar flex h-full min-h-0 flex-col gap-3 overflow-y-auto text-[13px] xl:overflow-hidden">
      <header className="flex h-14 shrink-0 items-center justify-between gap-3">
        <h1 className="text-app text-[22px] font-semibold">{t('chatAi.title')}</h1>
        <RefreshButton onClick={reloadConfiguration} loading={isLoadingConfiguration} />
      </header>

      <div className="grid min-h-0 shrink-0 gap-3 xl:flex-1 xl:grid-cols-[minmax(560px,1.18fr)_minmax(400px,0.82fr)]">
        <div className="app-scrollbar flex min-h-0 flex-col gap-3 xl:overflow-y-auto xl:pr-1">
          <ConfigCard title={t('chatAi.status.title')} description={t('chatAi.status.description')}>
            <ToggleRow
              label={t('chatAi.status.enabled')}
              description={t('chatAi.status.enabledHint')}
              checked={configuration.enabled}
              onChange={(checked) => updateConfigurationField('enabled', checked)}
            />
            <ToggleRow
              label={t('chatAi.status.regulationsOnly')}
              description={t('chatAi.status.regulationsOnlyHint')}
              checked={configuration.regulationsOnly}
              onChange={(checked) => updateConfigurationField('regulationsOnly', checked)}
            />
            <ToggleRow
              label={t('chatAi.status.outOfScope')}
              description={t('chatAi.status.outOfScopeHint')}
              checked={configuration.allowOutOfScope}
              onChange={(checked) => updateConfigurationField('allowOutOfScope', checked)}
              last
            />
          </ConfigCard>

          <ConfigCard
            title={t('chatAi.dataSources.title')}
            description={t('chatAi.dataSources.description')}
          >
            <div className="grid gap-x-8 sm:grid-cols-2">
              {configuration.dataSources.map((source) => (
                <label
                  key={source.id}
                  className="border-app-border flex cursor-pointer items-center gap-3 border-b py-2.5"
                >
                  <input
                    type="checkbox"
                    className="peer sr-only"
                    checked={source.enabled}
                    onChange={(event) =>
                      updateConfigurationField(
                        'dataSources',
                        configuration.dataSources.map((item) =>
                          item.id === source.id ? { ...item, enabled: event.target.checked } : item,
                        ),
                      )
                    }
                  />
                  <span className="border-app-border peer-checked:bg-primary peer-checked:text-on-primary flex size-4 items-center justify-center rounded border">
                    {source.enabled && <Check size={12} strokeWidth={3} />}
                  </span>
                  <span className="text-app font-medium">{t(source.labelKey)}</span>
                </label>
              ))}
            </div>
          </ConfigCard>

          <ConfigCard
            title={t('chatAi.response.title')}
            description={t('chatAi.response.description')}
          >
            <div className="space-y-3 pt-2">
              <TextAreaField
                label={t('chatAi.response.welcome')}
                value={configuration.welcomeMessage}
                maxLength={300}
                onChange={(value) => updateConfigurationField('welcomeMessage', value)}
              />
              <TextAreaField
                label={t('chatAi.response.fallback')}
                value={configuration.fallbackMessage}
                maxLength={300}
                onChange={(value) => updateConfigurationField('fallbackMessage', value)}
              />
              <div className="grid gap-3 sm:grid-cols-2">
                <SelectField
                  label={t('chatAi.response.tone')}
                  value={configuration.tone}
                  onChange={(value) =>
                    updateConfigurationField('tone', value as ChatAiConfiguration['tone'])
                  }
                  options={['friendly', 'concise', 'formal']}
                  optionKey="chatAi.tones"
                />
                <SelectField
                  label={t('chatAi.response.language')}
                  value={configuration.language}
                  onChange={(value) =>
                    updateConfigurationField('language', value as ChatAiConfiguration['language'])
                  }
                  options={['vi', 'en']}
                  optionKey="chatAi.languages"
                />
              </div>
            </div>
          </ConfigCard>

          <ConfigCard title={t('chatAi.quick.title')} description={t('chatAi.quick.description')}>
            <div className="flex gap-2 py-2">
              <input
                value={draftQuestion}
                onChange={(event) => setDraftQuestion(event.target.value)}
                onKeyDown={(event) => event.key === 'Enter' && addQuestion()}
                placeholder={t('chatAi.quick.placeholder')}
                className="form-input min-w-0 flex-1"
              />
              <Button variant="secondary" onClick={addQuestion} disabled={!draftQuestion.trim()}>
                <span className="flex items-center gap-2 whitespace-nowrap">
                  <Plus size={15} />
                  {t('chatAi.quick.add')}
                </span>
              </Button>
            </div>
            <div className="divide-app-border divide-y">
              {configuration.quickQuestions.map((question, index) => (
                <div key={question.id} className="flex items-center gap-2 py-2">
                  <GripVertical className="text-app-muted shrink-0" size={16} />
                  <span className="text-app-muted w-5 text-center">{index + 1}</span>
                  {editingId === question.id ? (
                    <input
                      autoFocus
                      value={question.textKey}
                      onChange={(event) =>
                        updateConfigurationField(
                          'quickQuestions',
                          configuration.quickQuestions.map((item) =>
                            item.id === question.id
                              ? { ...item, textKey: event.target.value }
                              : item,
                          ),
                        )
                      }
                      onKeyDown={(event) => event.key === 'Enter' && setEditingId(null)}
                      className="form-input min-w-0 flex-1 py-1.5"
                    />
                  ) : (
                    <span className="text-app min-w-0 flex-1 truncate">{t(question.textKey)}</span>
                  )}
                  <button
                    type="button"
                    onClick={() => {
                      if (editingId === question.id) {
                        setEditingId(null)
                        return
                      }
                      updateConfigurationField(
                        'quickQuestions',
                        configuration.quickQuestions.map((item) =>
                          item.id === question.id ? { ...item, textKey: t(item.textKey) } : item,
                        ),
                      )
                      setEditingId(question.id)
                    }}
                    className="text-app-muted interactive-muted rounded-md p-1.5"
                    aria-label={t('chatAi.quick.edit')}
                  >
                    {editingId === question.id ? <Check size={15} /> : <Pencil size={15} />}
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      updateConfigurationField(
                        'quickQuestions',
                        configuration.quickQuestions.filter((item) => item.id !== question.id),
                      )
                    }
                    className="text-danger soft-danger rounded-md p-1.5"
                    aria-label={t('chatAi.quick.delete')}
                  >
                    <Trash2 size={15} />
                  </button>
                </div>
              ))}
            </div>
          </ConfigCard>
        </div>

        <section className="border-app-border bg-surface flex min-h-[620px] flex-col overflow-hidden rounded-xl border xl:min-h-0">
          <div className="border-app-border flex shrink-0 items-start justify-between gap-3 border-b p-4">
            <div>
              <h2 className="text-app text-sm font-semibold">{t('chatAi.preview.title')}</h2>
              <p className="text-app-muted mt-0.5">{t('chatAi.preview.description')}</p>
            </div>
            <Button
              variant="secondary"
              className="shrink-0 px-3"
              disabled={isSendingPreview}
              onClick={() => {
                setMessages([])
                setPreviewConversationId(null)
              }}
            >
              <span className="flex items-center gap-2">
                <RefreshCw size={15} />
                {t('chatAi.preview.refresh')}
              </span>
            </Button>
          </div>

          <div className="app-scrollbar min-h-0 flex-1 space-y-3 overflow-y-auto p-4">
            <AssistantMessage>
              <p>{configuration.welcomeMessage}</p>
              <p className="mt-2">{t('chatAi.preview.suggestions')}</p>
              <div className="mt-2 flex flex-wrap gap-2">
                {questionTexts.map((question) => (
                  <button
                    key={question}
                    type="button"
                    onClick={() => void sendPreview(question)}
                    disabled={isSendingPreview}
                    className="border-primary text-primary hover:bg-surface-muted rounded-lg border px-3 py-1.5 text-left transition"
                  >
                    {question}
                  </button>
                ))}
              </div>
            </AssistantMessage>

            {messages.map((message) =>
              message.role === 'user' ? (
                <div key={message.id} className="ml-auto max-w-[85%]">
                  <div className="soft-primary rounded-xl rounded-br-sm px-3 py-2">
                    {message.content}
                  </div>
                </div>
              ) : (
                <AssistantMessage key={message.id}>{message.content}</AssistantMessage>
              ),
            )}

            {isSendingPreview && <p className="text-app-muted">{t('chatAi.preview.waiting')}</p>}
          </div>

          <div className="border-app-border shrink-0 border-t p-3">
            <div className="flex gap-2">
              <input
                value={previewInput}
                onChange={(event) => setPreviewInput(event.target.value)}
                onKeyDown={(event) => {
                  if (event.key === 'Enter') void sendPreview()
                }}
                placeholder={t('chatAi.preview.placeholder')}
                className="form-input min-w-0 flex-1"
              />
              <Button
                onClick={() => void sendPreview()}
                disabled={isSendingPreview || !previewInput.trim()}
                className="px-3"
                aria-label={t('chatAi.preview.send')}
              >
                <Send size={17} />
              </Button>
            </div>
            <p className="text-app-muted mt-2 flex items-center gap-1.5">
              <Info size={14} /> {t('chatAi.preview.note')}
            </p>
          </div>
        </section>
      </div>

      <footer className="border-app-border flex shrink-0 justify-end gap-2 border-t pt-3">
        <Button
          variant="secondary"
          onClick={() => void handleRestoreDefaultConfiguration()}
          disabled={isSavingConfiguration}
        >
          <span className="flex items-center gap-2">
            <RotateCcw size={15} />
            {t('chatAi.actions.restore')}
          </span>
        </Button>
        <Button onClick={() => void handleSaveConfiguration()} disabled={isSavingConfiguration}>
          <span className="flex items-center gap-2">
            {isSavingConfiguration ? (
              <Loader2 size={15} className="animate-spin" />
            ) : (
              <Save size={15} />
            )}
            {t('chatAi.actions.save')}
          </span>
        </Button>
      </footer>
    </div>
  )
}

function ConfigCard({
  title,
  description,
  children,
}: {
  title: string
  description: string
  children: React.ReactNode
}) {
  return (
    <section className="border-app-border bg-surface shrink-0 rounded-xl border px-4 py-3">
      <div className="border-app-border border-b pb-2">
        <h2 className="text-app text-sm font-semibold">{title}</h2>
        <p className="text-app-muted mt-0.5">{description}</p>
      </div>
      {children}
    </section>
  )
}

function ToggleRow({
  label,
  description,
  checked,
  onChange,
  last = false,
}: {
  label: string
  description: string
  checked: boolean
  onChange: (checked: boolean) => void
  last?: boolean
}) {
  return (
    <div
      className={`flex items-center justify-between gap-4 py-2.5 ${last ? '' : 'border-app-border border-b'}`}
    >
      <div>
        <p className="text-app font-semibold">{label}</p>
        <p className="text-app-muted mt-0.5">{description}</p>
      </div>
      <button
        type="button"
        role="switch"
        aria-checked={checked}
        onClick={() => onChange(!checked)}
        className={`${checked ? 'bg-primary' : 'bg-app-border'} relative h-6 w-11 shrink-0 rounded-full transition-colors`}
      >
        <span
          className={`${checked ? 'translate-x-6' : 'translate-x-1'} bg-surface absolute top-1 left-0 size-4 rounded-full shadow-sm transition-transform`}
        />
      </button>
    </div>
  )
}

function TextAreaField({
  label,
  value,
  maxLength,
  onChange,
}: {
  label: string
  value: string
  maxLength: number
  onChange: (value: string) => void
}) {
  return (
    <label className="block">
      <span className="text-app mb-1 block font-semibold">{label}</span>
      <textarea
        value={value}
        maxLength={maxLength}
        onChange={(event) => onChange(event.target.value)}
        rows={2}
        className="form-input resize-none"
      />
      <span className="text-app-muted mt-0.5 block text-right">
        {value.length}/{maxLength}
      </span>
    </label>
  )
}

function SelectField({
  label,
  value,
  options,
  optionKey,
  onChange,
}: {
  label: string
  value: string
  options: string[]
  optionKey: string
  onChange: (value: string) => void
}) {
  const { t } = useTranslation()
  return (
    <label>
      <span className="text-app mb-1 block font-semibold">{label}</span>
      <select
        value={value}
        onChange={(event) => onChange(event.target.value)}
        className="form-input"
      >
        {options.map((option) => (
          <option key={option} value={option}>
            {t(`${optionKey}.${option}`)}
          </option>
        ))}
      </select>
    </label>
  )
}

function AssistantMessage({ children }: { children: React.ReactNode }) {
  return (
    <div className="flex max-w-[94%] items-start gap-2">
      <span className="bg-primary text-on-primary flex size-8 shrink-0 items-center justify-center rounded-lg">
        <Bot size={17} />
      </span>
      <div className="min-w-0">
        <div className="bg-surface-muted text-app whitespace-pre-line rounded-xl rounded-tl-sm px-3 py-2 leading-5">
          {children}
        </div>
      </div>
    </div>
  )
}
