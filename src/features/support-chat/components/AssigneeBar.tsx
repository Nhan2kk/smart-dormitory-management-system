import { useEffect, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { useAppStore } from '../../../app/store'
import { Modal } from '../../../common/components/Modal'
import { ConfirmDialog } from '../../../common/components/ConfirmDialog'
import type { ChatConversation, ChatEmployee } from '../../../common/types'
import { supportChatApi } from '../api/support-chat.api'
export function AssigneeBar({
  conversation,
  canReply,
  onChanged,
}: {
  conversation: ChatConversation
  canReply: boolean
  onChanged: (c: ChatConversation) => void
}) {
  const { t } = useTranslation()
  const { notify } = useAppStore()
  const [transfer, setTransfer] = useState(false)
  const [close, setClose] = useState(false)
  const [employees, setEmployees] = useState<ChatEmployee[]>([])
  const [employee, setEmployee] = useState('')
  const [note, setNote] = useState('')
  const [busy, setBusy] = useState(false)
  useEffect(() => {
    if (transfer)
      void supportChatApi
        .employees()
        .then(setEmployees)
        .catch((error) => notify(error.message, 'error'))
  }, [transfer, notify])
  const action = async (name: 'assign' | 'transfer' | 'close' | 'reopen') => {
    setBusy(true)
    try {
      onChanged(
        await supportChatApi.action(
          name,
          conversation.id,
          name === 'transfer' ? employee : undefined,
          note,
        ),
      )
      setTransfer(false)
      setClose(false)
    } catch (error) {
      notify(error instanceof Error ? error.message : String(error), 'error')
    } finally {
      setBusy(false)
    }
  }
  return (
    <div className="border-app-border flex flex-wrap items-center gap-2 border-b p-3 text-xs">
      <span className="mr-auto">
        {conversation.assignedEmployeeName
          ? t('supportChat.assigned', { name: conversation.assignedEmployeeName })
          : t('supportChat.unassigned')}
      </span>
      {canReply && (
        <>
          {conversation.status === 'CLOSED' ? (
            <button
              className="support-button"
              disabled={busy}
              onClick={() => void action('reopen')}
            >
              {t('supportChat.reopen')}
            </button>
          ) : (
            <>
              {!conversation.assignedEmployeeId && (
                <button
                  className="support-button"
                  disabled={busy}
                  onClick={() => void action('assign')}
                >
                  {t('supportChat.claim')}
                </button>
              )}
              <button className="support-button" disabled={busy} onClick={() => setTransfer(true)}>
                {t('supportChat.transfer')}
              </button>
              <button className="support-button" disabled={busy} onClick={() => setClose(true)}>
                {t('supportChat.close')}
              </button>
            </>
          )}
        </>
      )}
      {transfer && (
        <Modal
          title={t('supportChat.transfer')}
          onClose={() => setTransfer(false)}
          size="sm"
          busy={busy}
          footer={
            <button
              className="support-button"
              disabled={!employee || busy}
              onClick={() => void action('transfer')}
            >
              {t('supportChat.transfer')}
            </button>
          }
        >
          <div className="space-y-3">
            <select
              className="support-input w-full"
              aria-label={t('supportChat.employee')}
              value={employee}
              onChange={(e) => setEmployee(e.target.value)}
            >
              <option value="">{t('supportChat.chooseEmployee')}</option>
              {employees.map((e) => (
                <option key={e.id} value={e.id}>
                  {e.name}
                </option>
              ))}
            </select>
            <textarea
              className="support-input w-full"
              aria-label={t('supportChat.handoverNote')}
              placeholder={t('supportChat.handoverNote')}
              maxLength={2000}
              value={note}
              onChange={(e) => setNote(e.target.value)}
            />
          </div>
        </Modal>
      )}
      <ConfirmDialog
        open={close}
        title={t('supportChat.close')}
        message={t('supportChat.close')}
        confirmLabel={t('supportChat.close')}
        cancelLabel={t('supportChat.cancel')}
        onCancel={() => setClose(false)}
        onConfirm={() => action('close')}
        loading={busy}
      />
    </div>
  )
}
