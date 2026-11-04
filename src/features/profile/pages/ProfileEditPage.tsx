import {
  Camera,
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
import { useAvatarChange } from '../../../common/hooks/useAvatarChange'
import type { StudentAccountProfile } from '../../../common/types'
import { getStudentProfile } from '../api/profile.api'
import { ProfileAvatar, ProfileField, ProfileSection } from '../components/ProfileUi'
import { Skeleton } from '../../../common/components/Motion'

/** Số dòng cố định giữa loading và dữ liệu; nội dung đầy đủ vẫn đọc được qua title. */
function ProfileValue({
  children,
  loading = false,
  multiline = false,
}: {
  children?: string
  loading?: boolean
  multiline?: boolean
}) {
  return (
    <p
      title={loading ? undefined : children}
      className={`text-app font-medium leading-5 ${multiline ? 'h-10 line-clamp-2' : 'h-5 truncate'}`}
    >
      {loading ? <Skeleton className={`${multiline ? 'h-10' : 'h-5'} w-4/5`} /> : children || '—'}
    </p>
  )
}

function ProfileText({ children, loading }: { children?: string; loading: boolean }) {
  return (
    <span
      title={loading ? undefined : children}
      className={`inline-block h-5 max-w-full truncate align-bottom leading-5 ${loading ? 'motion-skeleton min-w-20 text-transparent select-none' : ''}`}
    >
      {loading ? '\u00a0' : children || '—'}
    </span>
  )
}

export function ProfileEditPage() {
  const { t } = useTranslation()
  const avatar = useAvatarChange()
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

  // Dùng cùng một cây bố cục khi tải và khi có dữ liệu; không thay cả trang bằng khung khác.
  const loading = !profile

  const educationDetails: [string, string | undefined][] = [
    [t('profile.fields.program'), profile?.education.program],
    [t('profile.fields.enrollmentDate'), profile?.education.enrollmentDate],
    [t('profile.fields.educationLevel'), profile?.education.educationLevel],
    [t('profile.fields.campus'), profile?.education.campus],
    [t('profile.fields.className'), profile?.className],
    [t('profile.fields.faculty'), profile?.education.faculty],
    [t('profile.fields.fieldOfStudy'), profile?.education.fieldOfStudy],
    [t('profile.fields.major'), profile?.education.major],
    [t('profile.fields.university'), profile?.education.university],
    [t('profile.fields.academicPeriod'), profile?.education.academicPeriod],
    [t('profile.fields.currentAcademicYear'), profile?.education.currentAcademicYear],
    [t('profile.fields.cohort'), profile?.education.cohort],
  ]

  return (
    <div
      aria-busy={loading}
      className="flex h-full min-h-0 flex-col gap-3 overflow-hidden text-[13px]"
    >
      <header className="shrink-0 h-14 flex items-center">
        <h1 className="text-app text-[22px] font-semibold">{t('profile.title')}</h1>
      </header>

      <div className="app-scrollbar grid min-h-0 flex-1 gap-3 overflow-y-auto xl:grid-cols-[280px_minmax(0,1fr)] xl:overflow-hidden">
        <aside className="app-scrollbar grid min-h-0 content-start gap-3 xl:overflow-y-auto">
          <div className="border-app-border bg-surface overflow-hidden rounded-xl border">
            <div className="from-primary/25 to-secondary/30 h-16 bg-gradient-to-r xl:h-20" />
            <section className="-mt-9 flex items-end gap-3 px-4 xl:-mt-12 xl:flex-col xl:items-center xl:text-center">
              <button
                type="button"
                disabled={!profile || avatar.busy}
                onClick={avatar.pick}
                aria-label={t('avatar.change')}
                title={t('avatar.change')}
                className="group relative shrink-0 rounded-full"
              >
                <ProfileAvatar
                  profile={profile && { ...profile, avatarUrl: avatar.avatarUrl ?? undefined }}
                  className="h-20 w-20 xl:h-28 xl:w-28"
                />
                <span className="bg-primary text-on-primary ring-surface absolute right-0 bottom-0 grid h-7 w-7 place-items-center rounded-full ring-2 transition group-hover:scale-110">
                  <Camera size={14} />
                </span>
              </button>
              <div className="min-w-0 pb-1 xl:pb-0">
                <h2 className="text-app truncate text-base font-semibold xl:mt-1">
                  <ProfileText loading={loading}>{profile?.fullName}</ProfileText>
                </h2>
                <p className="text-app-muted mt-0.5">
                  <ProfileText loading={loading}>{profile?.studentCode}</ProfileText>
                </p>
                <span className="soft-success status-badge text-success mt-1.5">
                  <ProfileText loading={loading}>{t('profile.activeAccount')}</ProfileText>
                </span>
                {profile?.dormFinancialStatus === 'unsettled' && (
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
                  [Users, t('profile.fields.className'), profile?.className],
                  [Mail, t('profile.fields.email'), profile?.personal.email],
                  [Phone, t('profile.fields.phone'), profile?.personal.phone],
                ].map(([Icon, label, value]) => {
                  const RowIcon = Icon as typeof Users
                  return (
                    <div
                      key={label as string}
                      className="bg-surface-muted/60 flex min-w-0 items-center gap-2.5 rounded-lg px-2.5 py-2"
                    >
                      <span className="soft-primary grid h-8 w-8 shrink-0 place-items-center rounded-lg">
                        {loading ? (
                          <Skeleton className="h-8 w-8 rounded-lg" />
                        ) : (
                          <RowIcon size={15} />
                        )}
                      </span>
                      <div className="min-w-0">
                        <dt className="text-app-muted text-xs">{label as string}</dt>
                        <dd className="text-app break-words font-semibold leading-tight">
                          <ProfileText loading={loading}>{value as string}</ProfileText>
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
                <dd className="text-app font-semibold">
                  <ProfileText loading={loading}>{profile?.payment.accountHolder}</ProfileText>
                </dd>
              </div>
              <div className="bg-surface-muted/60 rounded-lg px-2.5 py-1.5">
                <dt className="text-app-muted text-xs">{t('profile.fields.accountNumber')}</dt>
                <dd className="text-app font-semibold tracking-wide">
                  <ProfileText loading={loading}>{profile?.payment.accountNumber}</ProfileText>
                </dd>
              </div>
              <div className="bg-surface-muted/60 rounded-lg px-2.5 py-1.5">
                <dt className="text-app-muted text-xs">{t('profile.fields.bank')}</dt>
                <dd className="text-app font-semibold">
                  <ProfileText loading={loading}>
                    {profile
                      ? `${profile.payment.bank} · ${profile.payment.bankBranch}`
                      : undefined}
                  </ProfileText>
                </dd>
              </div>
            </dl>
          </section>
        </aside>

        <main className="border-app-border bg-surface flex flex-col rounded-xl border px-3 pb-3 sm:px-4 sm:pb-4 xl:min-h-0 xl:overflow-hidden">
          <ProfileSection
            loading={loading}
            title={t('profile.educationInfo')}
            icon={GraduationCap}
            embedded
          >
            <div className="grid grid-cols-2 gap-2 lg:grid-cols-4">
              {educationDetails.map(([label, value]) => (
                <div key={label} className="flex min-h-0 items-center xl:px-3 xl:py-1">
                  <ProfileField loading={loading} label={label}>
                    <ProfileValue loading={loading}>{value}</ProfileValue>
                  </ProfileField>
                </div>
              ))}
            </div>
          </ProfileSection>

          <ProfileSection
            loading={loading}
            title={t('profile.personalInfo')}
            icon={UserRound}
            embedded
          >
            <div className="grid grid-cols-2 gap-x-4 gap-y-2 lg:grid-cols-4">
              <ProfileField loading={loading} label={t('profile.fields.fullName')}>
                <ProfileValue loading={loading}>{profile?.fullName}</ProfileValue>
              </ProfileField>
              <ProfileField loading={loading} label={t('profile.fields.birthDate')}>
                <ProfileValue loading={loading}>{profile?.personal.birthDate}</ProfileValue>
              </ProfileField>
              <ProfileField loading={loading} label={t('profile.fields.birthPlace')}>
                <ProfileValue loading={loading}>{profile?.personal.birthPlace}</ProfileValue>
              </ProfileField>
              <ProfileField loading={loading} label={t('profile.fields.gender')}>
                <ProfileValue loading={loading}>
                  {t(`profile.values.${profile?.personal.gender}`)}
                </ProfileValue>
              </ProfileField>
              <ProfileField loading={loading} label={t('profile.fields.nationality')}>
                <ProfileValue loading={loading}>{profile?.personal.nationality}</ProfileValue>
              </ProfileField>
              <ProfileField loading={loading} label={t('profile.fields.ethnicity')}>
                <ProfileValue loading={loading}>{profile?.personal.ethnicity}</ProfileValue>
              </ProfileField>
              <ProfileField loading={loading} label={t('profile.fields.religion')}>
                <ProfileValue loading={loading}>
                  {profile?.personal.religion === 'none'
                    ? t('profile.values.none')
                    : profile?.personal.religion}
                </ProfileValue>
              </ProfileField>
              <ProfileField loading={loading} label={t('profile.fields.email')}>
                <ProfileValue loading={loading}>{profile?.personal.email}</ProfileValue>
              </ProfileField>
              <ProfileField loading={loading} label={t('profile.fields.phone')}>
                <ProfileValue loading={loading}>{profile?.personal.phone}</ProfileValue>
              </ProfileField>
              <ProfileField loading={loading} label={t('profile.fields.beneficiaryGroup')}>
                <ProfileValue loading={loading}>{profile?.personal.beneficiaryGroup}</ProfileValue>
              </ProfileField>
              <ProfileField loading={loading} label={t('profile.fields.policyCategory')}>
                <ProfileValue loading={loading}>{profile?.personal.policyCategory}</ProfileValue>
              </ProfileField>
              <ProfileField loading={loading} label={t('profile.fields.region')}>
                <ProfileValue loading={loading}>{profile?.personal.region}</ProfileValue>
              </ProfileField>
            </div>
          </ProfileSection>

          <div className="grid xl:min-h-0 xl:flex-1 xl:grid-rows-[auto_auto_minmax(0,1fr)]">
            <ProfileSection
              loading={loading}
              title={t('profile.identityInfo')}
              icon={IdCard}
              embedded
              className="xl:flex xl:min-h-0 xl:flex-col"
              contentClassName="xl:min-h-0 xl:flex-1"
            >
              <div className="grid grid-cols-2 gap-x-4 gap-y-2 sm:grid-cols-3 xl:grid-cols-5">
                <ProfileField loading={loading} label={t('profile.fields.documentType')}>
                  <ProfileValue loading={loading}>
                    {t(`profile.values.${profile?.identity.documentType}`)}
                  </ProfileValue>
                </ProfileField>
                <ProfileField loading={loading} label={t('profile.fields.documentNumber')}>
                  <ProfileValue loading={loading}>{profile?.identity.documentNumber}</ProfileValue>
                </ProfileField>
                <ProfileField loading={loading} label={t('profile.fields.issuedAt')}>
                  <ProfileValue loading={loading}>{profile?.identity.issuedAt}</ProfileValue>
                </ProfileField>
                <ProfileField loading={loading} label={t('profile.fields.issuedBy')}>
                  <ProfileValue loading={loading}>{profile?.identity.issuedBy}</ProfileValue>
                </ProfileField>
                <ProfileField loading={loading} label={t('profile.fields.expiresAt')}>
                  <ProfileValue loading={loading}>{profile?.identity.expiresAt}</ProfileValue>
                </ProfileField>
              </div>
            </ProfileSection>

            <ProfileSection
              loading={loading}
              title={t('profile.contactInfo')}
              icon={ContactRound}
              embedded
              className="xl:flex xl:min-h-0 xl:flex-col"
              contentClassName="xl:min-h-0 xl:flex-1"
            >
              <div className="grid gap-3 sm:grid-cols-2">
                <ProfileField loading={loading} label={t('profile.fields.permanentAddress')}>
                  <ProfileValue loading={loading} multiline>
                    {profile?.contact?.permanentAddress}
                  </ProfileValue>
                </ProfileField>
                <ProfileField loading={loading} label={t('profile.fields.currentAddress')}>
                  <ProfileValue loading={loading} multiline>
                    {profile?.contact?.currentAddress}
                  </ProfileValue>
                </ProfileField>
              </div>
            </ProfileSection>

            <ProfileSection
              loading={loading}
              title={t('profile.emergencyContacts')}
              icon={ContactRound}
              embedded
              className="xl:flex xl:min-h-0 xl:flex-col"
              contentClassName="xl:min-h-0 xl:flex-1"
            >
              <div className="border-app-border grid overflow-hidden rounded-lg border sm:grid-cols-2 xl:h-full">
                {(profile?.emergencyContacts ?? [null, null]).map((contact, index) => (
                  <div
                    key={contact?.id ?? index}
                    className="border-app-border flex min-h-0 flex-col justify-center border-b px-3 py-2 last:border-b-0 sm:border-r sm:border-b-0 sm:last:border-r-0"
                  >
                    <div className="flex items-center justify-between gap-3">
                      <p className="text-app truncate font-semibold">
                        <ProfileText loading={loading}>{contact?.fullName}</ProfileText>
                      </p>
                      <span className="soft-primary text-primary shrink-0 rounded-full px-2 py-0.5 font-semibold">
                        <ProfileText loading={loading}>{contact?.relationship}</ProfileText>
                      </span>
                    </div>
                    <dl className="mt-2 grid gap-x-4 gap-y-1 sm:grid-cols-[120px_minmax(0,1fr)]">
                      <div>
                        <dt className="text-app-muted">{t('profile.fields.phone')}</dt>
                        <dd className="text-app font-medium">
                          <ProfileText loading={loading}>{contact?.phone}</ProfileText>
                        </dd>
                      </div>
                      <div className="min-w-0">
                        <dt className="text-app-muted">{t('profile.fields.address')}</dt>
                        <dd className="text-app line-clamp-2 font-medium" title={contact?.address}>
                          <ProfileText loading={loading}>{contact?.address}</ProfileText>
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
