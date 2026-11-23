import { ArrowLeft, CheckCircle2, Eye, EyeOff, KeyRound, Mail, ShieldCheck, UserRound } from 'lucide-react'
import { useState, type FormEvent } from 'react'
import { useTranslation } from 'react-i18next'
import { Link, useNavigate } from 'react-router'
import logo from '../../../assets/images/logo.png'
import campusBackground from '../../../assets/images/dormitory-login-campus.webp'
import { ROUTE_PATHS } from '../../../app/router/route.constants'
import { useAppStore } from '../../../app/store'
import type { PasswordResetStartResponse } from '../../../common/types'
import { confirmPasswordReset, requestPasswordReset } from '../api/auth.api'

export function ForgotPasswordPage() {
  const { t } = useTranslation()
  const navigate = useNavigate()
  const { notify } = useAppStore()
  const [username, setUsername] = useState('')
  const [email, setEmail] = useState('')
  const [request, setRequest] = useState<PasswordResetStartResponse | null>(null)
  const [otp, setOtp] = useState('')
  const [newPassword, setNewPassword] = useState('')
  const [confirmPassword, setConfirmPassword] = useState('')
  const [showPassword, setShowPassword] = useState(false)
  const [submitting, setSubmitting] = useState(false)

  const startReset = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    if (submitting) return
    setSubmitting(true)
    try {
      const response = await requestPasswordReset(username.trim(), email.trim())
      setRequest(response)
      notify(t('auth.otpSent'), 'success')
    } catch (requestError) {
      const message = requestError instanceof Error ? requestError.message : t('auth.otpSendError')
      notify(message, 'error')
    } finally {
      setSubmitting(false)
    }
  }

  const finishReset = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    if (!request || submitting) return
    if (newPassword !== confirmPassword) {
      notify(t('auth.passwordMismatch'), 'error')
      return
    }
    setSubmitting(true)
    try {
      await confirmPasswordReset({
        requestId: request.requestId,
        otp,
        newPassword,
        confirmPassword,
      })
      notify(t('auth.resetPasswordSuccess'), 'success')
      void navigate(ROUTE_PATHS.login, { replace: true })
    } catch (requestError) {
      const message =
        requestError instanceof Error ? requestError.message : t('auth.resetPasswordError')
      notify(message, 'error')
    } finally {
      setSubmitting(false)
    }
  }

  return (
    // Cùng nền và kiểu thẻ kính với trang đăng nhập; màu nhấn theo màu hệ thống (`system-accent`).
    <main className="system-accent login-page relative h-full overflow-hidden">
      <img
        src={campusBackground}
        alt=""
        className="absolute inset-0 h-full w-full object-cover object-[50%_80%]"
      />
      <div className="login-hero-tint absolute inset-0" />
      <div className="relative z-10 flex h-full items-center justify-center p-4 sm:p-6">
        <section className="app-scrollbar max-h-full w-full max-w-[520px] overflow-y-auto login-card rounded-3xl border px-6 py-7 backdrop-blur-xl sm:px-10 sm:py-9">
          <div className="text-center">
            <div className="mx-auto grid h-16 w-16 place-items-center rounded-2xl border border-white/40 bg-white/10">
              <img src={logo} alt={t('common.systemName')} className="h-10 w-10 object-contain" />
            </div>
            <h1 className="mt-5 text-2xl font-bold tracking-tight">
              {t('auth.forgotPasswordTitle')}
            </h1>
            <p className="mt-2 text-sm leading-6 text-white/75">
              {request ? t('auth.enterOtpDescription') : t('auth.forgotPasswordDescription')}
            </p>
          </div>

          {!request ? (
            <form className="mt-7 space-y-4" onSubmit={startReset}>
              <label htmlFor="recovery-username" className="block">
                <span className="mb-2 block text-sm font-semibold">{t('auth.username')}</span>
                <div className="flex h-14 items-center rounded-xl border border-white/60 bg-white/10 px-4 focus-within:border-white">
                  <UserRound size={19} className="shrink-0 text-white/75" />
                  <input
                    id="recovery-username"
                    autoFocus
                    autoComplete="username"
                    required
                    maxLength={100}
                    value={username}
                    onChange={(event) => setUsername(event.target.value)}
                    placeholder={t('auth.usernamePlaceholder')}
                    className="login-input h-full min-w-0 flex-1 bg-transparent px-3 outline-none placeholder:text-white/50"
                  />
                </div>
              </label>
              <label htmlFor="recovery-email" className="block">
                <span className="mb-2 block text-sm font-semibold">{t('auth.recoveryEmail')}</span>
                <div className="flex h-14 items-center rounded-xl border border-white/60 bg-white/10 px-4 focus-within:border-white">
                  <Mail size={19} className="shrink-0 text-white/75" />
                  <input
                    id="recovery-email"
                    type="email"
                    autoComplete="email"
                    required
                    value={email}
                    onChange={(event) => setEmail(event.target.value)}
                    placeholder={t('auth.recoveryEmailPlaceholder')}
                    className="login-input h-full min-w-0 flex-1 bg-transparent px-3 outline-none placeholder:text-white/50"
                  />
                </div>
              </label>
              <p className="text-xs leading-5 text-white/70">
                {t('auth.recoveryChannelHint')}
              </p>
              <button
                type="submit"
                disabled={submitting}
                className="mt-2 inline-flex h-13 w-full items-center justify-center gap-2 rounded-xl login-submit px-5 font-semibold disabled:opacity-60"
              >
                <ShieldCheck size={18} />
                {submitting ? t('auth.sendingOtp') : t('auth.sendOtp')}
              </button>
            </form>
          ) : (
            <form className="mt-7 space-y-4" onSubmit={finishReset}>
              <div className="rounded-xl border border-white/25 bg-white/10 px-4 py-3 text-sm">
                <div className="flex items-center gap-2 font-semibold">
                  <CheckCircle2 size={17} className="text-primary" />
                  {t('auth.sentByEmail')}
                </div>
                <p className="mt-1 text-white/75">{request.maskedDestination}</p>
              </div>
              <label className="block" htmlFor="otp">
                <span className="mb-2 block text-sm font-semibold">{t('auth.otp')}</span>
                <input
                  id="otp"
                  inputMode="numeric"
                  autoComplete="one-time-code"
                  pattern="[0-9]{6}"
                  maxLength={6}
                  required
                  value={otp}
                  onChange={(event) => setOtp(event.target.value.replace(/\D/g, '').slice(0, 6))}
                  className="login-input h-13 w-full rounded-xl border border-white/60 bg-white/10 px-4 text-center text-xl tracking-[0.45em] outline-none focus:border-white"
                  placeholder="000000"
                />
              </label>
              {[
                {
                  id: 'reset-new-password',
                  label: t('auth.newPassword'),
                  value: newPassword,
                  setter: setNewPassword,
                },
                {
                  id: 'reset-confirm-password',
                  label: t('auth.confirmPassword'),
                  value: confirmPassword,
                  setter: setConfirmPassword,
                },
              ].map((field) => (
                <label key={field.id} className="block" htmlFor={field.id}>
                  <span className="mb-2 block text-sm font-semibold">{field.label}</span>
                  <div className="flex h-13 items-center rounded-xl border border-white/60 bg-white/10 px-4 pr-2 focus-within:border-white">
                    <KeyRound size={18} className="shrink-0 text-white/75" />
                    <input
                      id={field.id}
                      type={showPassword ? 'text' : 'password'}
                      autoComplete="new-password"
                      minLength={8}
                      maxLength={72}
                      required
                      value={field.value}
                      onChange={(event) => field.setter(event.target.value)}
                      className="login-input h-full min-w-0 flex-1 bg-transparent px-3 outline-none"
                    />
                    <button
                      type="button"
                      aria-label={showPassword ? t('auth.hidePassword') : t('auth.showPassword')}
                      onClick={() => setShowPassword((current) => !current)}
                      className="rounded-lg p-2 text-white/75 hover:bg-white/10"
                    >
                      {showPassword ? <EyeOff size={18} /> : <Eye size={18} />}
                    </button>
                  </div>
                </label>
              ))}
              <p className="text-xs leading-5 text-white/70">{t('auth.passwordPolicy')}</p>
              <button
                type="submit"
                disabled={submitting}
                className="inline-flex h-13 w-full items-center justify-center rounded-xl login-submit px-5 font-semibold disabled:opacity-60"
              >
                {submitting ? t('auth.resettingPassword') : t('auth.resetPasswordAction')}
              </button>
              <button
                type="button"
                disabled={submitting}
                onClick={() => {
                  setRequest(null)
                  setOtp('')
                }}
                className="w-full rounded-lg py-2 text-sm font-medium text-white/80 hover:text-white"
              >
                {t('auth.useAnotherEmail')}
              </button>
            </form>
          )}

          <Link
            to={ROUTE_PATHS.login}
            className="mt-6 flex items-center justify-center gap-2 text-sm font-semibold text-primary"
          >
            <ArrowLeft size={16} />
            {t('auth.backToLogin')}
          </Link>
        </section>
      </div>
    </main>
  )
}
