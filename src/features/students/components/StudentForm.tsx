import { useState, type FormEvent, type ReactNode } from 'react'
import { useTranslation } from 'react-i18next'
import { Button } from '../../../common/components/Button/button'
import { EMPTY_STUDENT, GENDER_LABELS, ROOM_OPTIONS, STUDENT_STATUS_LABELS } from '../constants'
import type { StudentErrors, StudentFormProps, StudentInput } from '../../../common/types'
import { validateStudent } from '../validation/student.schema'

export function StudentForm({ student, onSubmit, onCancel }: StudentFormProps) {
  const { t } = useTranslation()
  const [form, setForm] = useState<StudentInput>(
    student
      ? {
          studentCode: student.studentCode,
          fullName: student.fullName,
          gender: student.gender,
          dateOfBirth: student.dateOfBirth,
          email: student.email,
          phone: student.phone,
          faculty: student.faculty,
          course: student.course,
          roomNumber: student.roomNumber,
          status: student.status,
        }
      : EMPTY_STUDENT,
  )
  const [errors, setErrors] = useState<StudentErrors>({})
  const [isSaving, setIsSaving] = useState(false)
  const inputClass =
    'bg-surface text-app border-app-border focus-token w-full rounded-lg border px-3 py-2'
  const setField = <K extends keyof StudentInput>(key: K, value: StudentInput[K]) =>
    setForm((current) => ({ ...current, [key]: value }))
  const submit = async (event: FormEvent) => {
    event.preventDefault()
    const nextErrors = validateStudent(form)
    setErrors(nextErrors)
    if (Object.keys(nextErrors).length) return
    setIsSaving(true)
    try {
      await onSubmit(form)
    } catch {
      return
    } finally {
      setIsSaving(false)
    }
  }
  const field = (labelKey: string, key: keyof StudentInput, input: ReactNode) => (
    <label className="text-app block text-sm font-medium">
      <span className="mb-1.5 block">{t(labelKey)} *</span>
      {input}
      {errors[key] && <span className="text-danger mt-1 block text-xs">{t(errors[key])}</span>}
    </label>
  )

  return (
    <form onSubmit={submit} className="space-y-5">
      <div className="grid gap-4 md:grid-cols-2">
        {field(
          'students.fields.studentCode',
          'studentCode',
          <input
            className={inputClass}
            value={form.studentCode}
            onChange={(event) => setField('studentCode', event.target.value.toUpperCase())}
            placeholder="SV2026011"
          />,
        )}
        {field(
          'students.fields.fullName',
          'fullName',
          <input
            className={inputClass}
            value={form.fullName}
            onChange={(event) => setField('fullName', event.target.value)}
          />,
        )}
        {field(
          'students.fields.dateOfBirth',
          'dateOfBirth',
          <input
            type="date"
            className={inputClass}
            value={form.dateOfBirth}
            onChange={(event) => setField('dateOfBirth', event.target.value)}
          />,
        )}
        {field(
          'students.fields.gender',
          'gender',
          <select
            className={inputClass}
            value={form.gender}
            onChange={(event) => setField('gender', event.target.value as StudentInput['gender'])}
          >
            {Object.entries(GENDER_LABELS).map(([value, key]) => (
              <option key={value} value={value}>
                {t(key)}
              </option>
            ))}
          </select>,
        )}
        {field(
          'students.fields.email',
          'email',
          <input
            type="email"
            className={inputClass}
            value={form.email}
            onChange={(event) => setField('email', event.target.value)}
          />,
        )}
        {field(
          'students.fields.phone',
          'phone',
          <input
            className={inputClass}
            value={form.phone}
            onChange={(event) => setField('phone', event.target.value)}
          />,
        )}
        {field(
          'students.fields.faculty',
          'faculty',
          <input
            className={inputClass}
            value={form.faculty}
            onChange={(event) => setField('faculty', event.target.value)}
          />,
        )}
        {field(
          'students.fields.course',
          'course',
          <input
            className={inputClass}
            value={form.course}
            onChange={(event) => setField('course', event.target.value)}
            placeholder="K47"
          />,
        )}
        {field(
          'students.fields.status',
          'status',
          <select
            className={inputClass}
            value={form.status}
            onChange={(event) => setField('status', event.target.value as StudentInput['status'])}
          >
            {Object.entries(STUDENT_STATUS_LABELS).map(([value, key]) => (
              <option key={value} value={value}>
                {t(key)}
              </option>
            ))}
          </select>,
        )}
        {field(
          'students.fields.room',
          'roomNumber',
          <select
            className={inputClass}
            value={form.roomNumber ?? ''}
            onChange={(event) => setField('roomNumber', event.target.value || null)}
          >
            <option value="">{t('students.fields.unassigned')}</option>
            {ROOM_OPTIONS.map((room) => (
              <option key={room}>{room}</option>
            ))}
          </select>,
        )}
      </div>
      <div className="border-app-border flex justify-end gap-3 border-t pt-4">
        <Button type="button" variant="secondary" onClick={onCancel}>
          {t('common.cancel')}
        </Button>
        <Button type="submit" disabled={isSaving}>
          {isSaving
            ? t('students.adding')
            : student
              ? t('students.saveChanges')
              : t('students.add')}
        </Button>
      </div>
    </form>
  )
}
