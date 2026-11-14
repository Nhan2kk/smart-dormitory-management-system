import { useMemo, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { useAppStore } from '../../../app/store'
import { Dropdown } from '../../../common/components'
import {
  FormDialog,
  FormField as Field,
  FormSection as SectionTitle,
  formInputClass,
} from '../../../common/components/FormDialog/FormDialog'
import { localizeSystemText } from '../../../common/utils/system-text'
import { studentApi } from '../api/student.api'
import { GENDER_LABELS } from '../constants'
import { StudentPayloadValidator } from '../utils/student-import'
import type { Gender, StudentCreatePayload } from '../../../common/types'

type Props = {
  onClose: () => void
  /** Gọi sau khi BE tạo xong để màn danh sách tải lại. */
  onCreated: () => void
}

const EMPTY: StudentCreatePayload = {
  studentCode: '',
  fullName: '',
  gender: '',
  dateOfBirth: null,
  cccd: null,
  email: null,
  phone: null,
  address: null,
  faculty: null,
  major: null,
  className: null,
  course: null,
  notes: null,
}

type TextField = Exclude<keyof StudentCreatePayload, 'gender'>

/** Popup thêm thủ công một sinh viên; tài khoản và mật khẩu ban đầu là mã sinh viên. */
export function StudentCreateDialog({ onClose, onCreated }: Props) {
  const { t } = useTranslation()
  const { notify } = useAppStore()
  const validator = useMemo(() => new StudentPayloadValidator(t), [t])
  const [form, setForm] = useState<StudentCreatePayload>(EMPTY)
  const [saving, setSaving] = useState(false)

  const setText = (field: TextField, value: string) =>
    setForm((current) => ({ ...current, [field]: value === '' ? null : value }))

  const payload = (): StudentCreatePayload => {
    const clean = (value: string | null) => {
      const trimmed = value?.trim() ?? ''
      return trimmed === '' ? null : trimmed
    }
    return {
      ...form,
      studentCode: (form.studentCode ?? '').trim().toUpperCase(),
      fullName: (form.fullName ?? '').trim().replace(/\s+/g, ' '),
      cccd: clean(form.cccd),
      email: clean(form.email)?.toLowerCase() ?? null,
      phone: clean(form.phone),
      address: clean(form.address),
      faculty: clean(form.faculty),
      major: clean(form.major),
      className: clean(form.className),
      course: clean(form.course),
      notes: clean(form.notes),
    }
  }

  const submit = async () => {
    const student = payload()
    const issues = validator.validate(student)
    if (issues.length > 0) {
      notify(issues[0], 'error')
      return
    }
    setSaving(true)
    try {
      await studentApi.create(student)
      notify(t('students.createDialog.success', { code: student.studentCode }), 'success')
      onCreated()
      onClose()
    } catch (error) {
      notify(
        error instanceof Error ? localizeSystemText(error.message, t) : t('common.unknownError'),
        'error',
      )
    } finally {
      setSaving(false)
    }
  }

  const input = (field: TextField, props: { type?: string; maxLength?: number } = {}) => (
    <input
      type={props.type ?? 'text'}
      maxLength={props.maxLength}
      value={(form[field] as string | null) ?? ''}
      onChange={(event) => setText(field, event.target.value)}
      className={formInputClass}
    />
  )

  return (
    <FormDialog
      title={t('students.createDialog.title')}
      onClose={onClose}
      onSubmit={() => void submit()}
      submitLabel={saving ? t('students.adding') : t('students.add')}
      saving={saving}
      note={t('students.importDialog.passwordNote')}
    >
      <SectionTitle>{t('students.createDialog.personal')}</SectionTitle>
      <Field label={t('students.fields.studentCode')} required>
        {input('studentCode', { maxLength: 30 })}
      </Field>
      <Field label={t('students.fields.fullName')} required>
        {input('fullName', { maxLength: 150 })}
      </Field>
      <Field label={t('students.fields.gender')} required>
        <Dropdown
          value={form.gender}
          placeholder={t('students.createDialog.chooseGender')}
          onChange={(value) => setForm((current) => ({ ...current, gender: value as Gender }))}
          options={(['male', 'female', 'other'] as const).map((gender) => ({
            value: gender,
            label: t(GENDER_LABELS[gender]),
          }))}
        />
      </Field>
      <Field label={t('students.fields.dateOfBirth')}>
        {input('dateOfBirth', { type: 'date' })}
      </Field>
      <Field label={t('students.createDialog.cccd')}>{input('cccd', { maxLength: 12 })}</Field>
      <Field label={t('students.fields.phone')}>{input('phone', { maxLength: 11 })}</Field>
      <Field label={t('students.fields.email')}>
        {input('email', { type: 'email', maxLength: 150 })}
      </Field>
      <Field label={t('students.createDialog.address')} wide>
        {input('address', { maxLength: 255 })}
      </Field>

      <SectionTitle>{t('students.createDialog.academic')}</SectionTitle>
      <Field label={t('students.fields.faculty')}>{input('faculty', { maxLength: 150 })}</Field>
      <Field label={t('students.createDialog.major')}>{input('major', { maxLength: 150 })}</Field>
      <Field label={t('students.createDialog.className')}>
        {input('className', { maxLength: 100 })}
      </Field>
      <Field label={t('students.createDialog.course')}>{input('course', { maxLength: 50 })}</Field>
      <Field label={t('students.createDialog.notes')} wide>
        {input('notes', { maxLength: 1000 })}
      </Field>
    </FormDialog>
  )
}
