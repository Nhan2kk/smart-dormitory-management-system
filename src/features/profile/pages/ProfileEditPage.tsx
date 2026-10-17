import {
  ContactRound,
  GraduationCap,
  IdCard,
  Mail,
  Phone,
  UserRound,
  Users,
  WalletCards,
} from 'lucide-react'
import { useEffect, useState } from 'react'
import { useTranslation } from 'react-i18next'
import type { StudentAccountProfile } from '../../../common/types'
import { getStudentProfile } from '../api/profile.api'
import { ProfileAvatar, ProfileField, ProfileSection } from '../components/ProfileUi'
import { SkeletonCard } from '../../../common/components/Motion'

function ProfileValue({ children }: { children: string }) {
  return <p className="text-app break-words font-medium leading-5">{children || '—'}</p>
}

export function ProfileEditPage() {
  const { t } = useTranslation()
  const [profile, setProfile] = useState<StudentAccountProfile | null>(null)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    let cancelled = false

    getStudentProfile()
      .then((data) => {
        if (!cancelled) setProfile(data)
      })
      .catch((reason: unknown) => {
        if (!cancelled) {
          setError(reason instanceof Error ? reason.message : 'Không thể tải hồ sơ sinh viên')
        }
      })

    return () => {
      cancelled = true
    }
  }, [])

  if (error) {
    return <div className="text-danger grid h-full place-items-center p-6">{error}</div>
  }

  if (!profile) {
    return (
      <div className="motion-stagger grid gap-3 md:grid-cols-2">
        <SkeletonCard label={t('common.loading')} lines={8} />
        <SkeletonCard label={t('common.loading')} lines={8} />
      </div>
    )
  }

  const educationDetails = [
    [t('profile.fields.program'), profile.education.program],
    [t('profile.fields.enrollmentDate'), profile.education.enrollmentDate],
    [t('profile.fields.educationLevel'), profile.education.educationLevel],
    [t('profile.fields.campus'), profile.education.campus],
    [t('profile.fields.className'), profile.className],
    [t('profile.fields.faculty'), profile.education.faculty],
    [t('profile.fields.fieldOfStudy'), profile.education.fieldOfStudy],
    [t('profile.fields.major'), profile.education.major],
    [t('profile.fields.university'), profile.education.university],
    [t('profile.fields.academicPeriod'), profile.education.academicPeriod],
    [t('profile.fields.currentAcademicYear'), profile.education.currentAcademicYear],
    [t('profile.fields.cohort'), profile.education.cohort],
  ]

  return (
    <div className="flex h-full min-h-0 flex-col gap-3 overflow-hidden text-[13px]">
      <header className="shrink-0 h-14 flex items-center">
        <h1 className="text-app text-[22px] font-semibold">{t('profile.title')}</h1>
      </header>

      <div className="app-scrollbar grid min-h-0 flex-1 gap-3 overflow-y-auto xl:grid-cols-[280px_minmax(0,1fr)] xl:overflow-hidden">
        <aside className="app-scrollbar grid min-h-0 content-start gap-3 xl:overflow-y-auto">
          <div className="border-app-border bg-surface overflow-hidden rounded-xl border">
            <div className="from-primary/25 to-secondary/30 h-16 bg-gradient-to-r xl:h-20" />
            <section className="-mt-9 flex items-end gap-3 px-4 xl:-mt-12 xl:flex-col xl:items-center xl:text-center">
              <ProfileAvatar profile={profile} className="h-20 w-20 shrink-0 xl:h-28 xl:w-28" />
              <div className="min-w-0 pb-1 xl:pb-0">
                <h2 className="text-app truncate text-base font-semibold xl:mt-1">
                  {profile.fullName}
                </h2>
                <p className="text-app-muted mt-0.5">{profile.studentCode}</p>
                <span className="soft-success status-badge text-success mt-1.5">
                  {t('profile.activeAccount')}
                </span>
                {profile.dormFinancialStatus === 'unsettled' && (
                  <span className="soft-warning status-badge mt-1.5 ml-1.5">
                    {t('students.dormFinancialStatus.unsettled')}
                  </span>
                )}
              </div>
            </section>

            <section className="p-4 pt-3">
              <h2 className="text-app text-sm font-semibold">{t('profile.accountInfo')}</h2>
              <dl className="mt-2.5 grid gap-2 sm:grid-cols-3 xl:grid-cols-1">
                {[
                  [Users, t('profile.fields.className'), profile.className],
                  [Mail, t('profile.fields.email'), profile.personal.email],
                  [Phone, t('profile.fields.phone'), profile.personal.phone],
                ].map(([Icon, label, value]) => {
                  const RowIcon = Icon as typeof Users
                  return (
                    <div
                      key={label as string}
                      className="bg-surface-muted/60 flex min-w-0 items-center gap-2.5 rounded-lg px-2.5 py-2"
                    >
                      <span className="soft-primary grid h-8 w-8 shrink-0 place-items-center rounded-lg">
                        <RowIcon size={15} />
                      </span>
                      <div className="min-w-0">
                        <dt className="text-app-muted text-xs">{label as string}</dt>
                        <dd className="text-app break-words font-semibold leading-tight">
                          {(value as string) || '—'}
                        </dd>
                      </div>
                    </div>
                  )
                })}
              </dl>
            </section>
          </div>

          <section className="border-app-border bg-surface shrink-0 rounded-xl border p-4">
            <h2 className="text-app flex items-center gap-2 text-sm font-semibold">
              <span className="soft-primary grid h-6 w-6 place-items-center rounded-lg">
                <WalletCards size={15} />
              </span>
              {t('profile.paymentInfo')}
            </h2>
            <dl className="mt-2.5 grid gap-2 sm:grid-cols-3 xl:grid-cols-1">
              <div className="bg-surface-muted/60 rounded-lg px-2.5 py-1.5">
                <dt className="text-app-muted text-xs">{t('profile.fields.accountHolder')}</dt>
                <dd className="text-app font-semibold">{profile.payment.accountHolder}</dd>
              </div>
              <div className="bg-surface-muted/60 rounded-lg px-2.5 py-1.5">
                <dt className="text-app-muted text-xs">{t('profile.fields.accountNumber')}</dt>
                <dd className="text-app font-semibold tracking-wide">
                  {profile.payment.accountNumber || '—'}
                </dd>
              </div>
              <div className="bg-surface-muted/60 rounded-lg px-2.5 py-1.5">
                <dt className="text-app-muted text-xs">{t('profile.fields.bank')}</dt>
                <dd className="text-app font-semibold">
                  {profile.payment.bank} · {profile.payment.bankBranch}
                </dd>
              </div>
            </dl>
          </section>
        </aside>

        <main className="border-app-border bg-surface flex flex-col rounded-xl border px-3 pb-3 sm:px-4 sm:pb-4 xl:min-h-0 xl:overflow-hidden">
          <ProfileSection title={t('profile.educationInfo')} icon={GraduationCap} embedded>
            <div className="grid grid-cols-2 gap-2 lg:grid-cols-4">
              {educationDetails.map(([label, value]) => (
                <div key={label} className="flex min-h-0 items-center xl:px-3 xl:py-1">
                  <ProfileField label={label}>
                    <ProfileValue>{value}</ProfileValue>
                  </ProfileField>
                </div>
              ))}
            </div>
          </ProfileSection>

          <ProfileSection title={t('profile.personalInfo')} icon={UserRound} embedded>
            <div className="grid grid-cols-2 gap-x-4 gap-y-2 lg:grid-cols-4">
              <ProfileField label={t('profile.fields.fullName')}>
                <ProfileValue>{profile.fullName}</ProfileValue>
              </ProfileField>
              <ProfileField label={t('profile.fields.birthDate')}>
                <ProfileValue>{profile.personal.birthDate}</ProfileValue>
              </ProfileField>
              <ProfileField label={t('profile.fields.birthPlace')}>
                <ProfileValue>{profile.personal.birthPlace}</ProfileValue>
              </ProfileField>
              <ProfileField label={t('profile.fields.gender')}>
                <ProfileValue>{t(`profile.values.${profile.personal.gender}`)}</ProfileValue>
              </ProfileField>
              <ProfileField label={t('profile.fields.nationality')}>
                <ProfileValue>{profile.personal.nationality}</ProfileValue>
              </ProfileField>
              <ProfileField label={t('profile.fields.ethnicity')}>
                <ProfileValue>{profile.personal.ethnicity}</ProfileValue>
              </ProfileField>
              <ProfileField label={t('profile.fields.religion')}>
                <ProfileValue>
                  {profile.personal.religion === 'none'
                    ? t('profile.values.none')
                    : profile.personal.religion}
                </ProfileValue>
              </ProfileField>
              <ProfileField label={t('profile.fields.email')}>
                <ProfileValue>{profile.personal.email}</ProfileValue>
              </ProfileField>
              <ProfileField label={t('profile.fields.phone')}>
                <ProfileValue>{profile.personal.phone}</ProfileValue>
              </ProfileField>
              <ProfileField label={t('profile.fields.beneficiaryGroup')}>
                <ProfileValue>{profile.personal.beneficiaryGroup}</ProfileValue>
              </ProfileField>
              <ProfileField label={t('profile.fields.policyCategory')}>
                <ProfileValue>{profile.personal.policyCategory}</ProfileValue>
              </ProfileField>
              <ProfileField label={t('profile.fields.region')}>
                <ProfileValue>{profile.personal.region}</ProfileValue>
              </ProfileField>
            </div>
          </ProfileSection>

          <div className="grid xl:min-h-0 xl:flex-1 xl:grid-rows-[auto_auto_minmax(0,1fr)]">
            <ProfileSection
              title={t('profile.identityInfo')}
              icon={IdCard}
              embedded
              className="xl:flex xl:min-h-0 xl:flex-col"
              contentClassName="xl:min-h-0 xl:flex-1"
            >
              <div className="grid grid-cols-2 gap-x-4 gap-y-2 sm:grid-cols-3 xl:grid-cols-5">
                <ProfileField label={t('profile.fields.documentType')}>
                  <ProfileValue>
                    {t(`profile.values.${profile.identity.documentType}`)}
                  </ProfileValue>
                </ProfileField>
                <ProfileField label={t('profile.fields.documentNumber')}>
                  <ProfileValue>{profile.identity.documentNumber}</ProfileValue>
                </ProfileField>
                <ProfileField label={t('profile.fields.issuedAt')}>
                  <ProfileValue>{profile.identity.issuedAt}</ProfileValue>
                </ProfileField>
                <ProfileField label={t('profile.fields.issuedBy')}>
                  <ProfileValue>{profile.identity.issuedBy}</ProfileValue>
                </ProfileField>
                <ProfileField label={t('profile.fields.expiresAt')}>
                  <ProfileValue>{profile.identity.expiresAt}</ProfileValue>
                </ProfileField>
              </div>
            </ProfileSection>

            <ProfileSection
              title={t('profile.contactInfo')}
              icon={ContactRound}
              embedded
              className="xl:flex xl:min-h-0 xl:flex-col"
              contentClassName="xl:min-h-0 xl:flex-1"
            >
              <div className="grid gap-3 sm:grid-cols-2">
                <ProfileField label={t('profile.fields.permanentAddress')}>
                  <ProfileValue>{profile.contact.permanentAddress}</ProfileValue>
                </ProfileField>
                <ProfileField label={t('profile.fields.currentAddress')}>
                  <ProfileValue>{profile.contact.currentAddress}</ProfileValue>
                </ProfileField>
              </div>
            </ProfileSection>

            <ProfileSection
              title={t('profile.emergencyContacts')}
              icon={ContactRound}
              embedded
              className="xl:flex xl:min-h-0 xl:flex-col"
              contentClassName="xl:min-h-0 xl:flex-1"
            >
              <div className="border-app-border grid overflow-hidden rounded-lg border sm:grid-cols-2 xl:h-full">
                {profile.emergencyContacts.map((contact) => (
                  <div
                    key={contact.id}
                    className="border-app-border flex min-h-0 flex-col justify-center border-b px-3 py-2 last:border-b-0 sm:border-r sm:border-b-0 sm:last:border-r-0"
                  >
                    <div className="flex items-center justify-between gap-3">
                      <p className="text-app truncate font-semibold">{contact.fullName}</p>
                      <span className="soft-primary text-primary shrink-0 rounded-full px-2 py-0.5 font-semibold">
                        {contact.relationship}
                      </span>
                    </div>
                    <dl className="mt-2 grid gap-x-4 gap-y-1 sm:grid-cols-[120px_minmax(0,1fr)]">
                      <div>
                        <dt className="text-app-muted">{t('profile.fields.phone')}</dt>
                        <dd className="text-app font-medium">{contact.phone}</dd>
                      </div>
                      <div className="min-w-0">
                        <dt className="text-app-muted">{t('profile.fields.address')}</dt>
                        <dd className="text-app line-clamp-2 font-medium" title={contact.address}>
                          {contact.address}
                        </dd>
                      </div>
                    </dl>
                  </div>
                ))}
              </div>
            </ProfileSection>
          </div>
        </main>
      </div>
    </div>
  )
}
