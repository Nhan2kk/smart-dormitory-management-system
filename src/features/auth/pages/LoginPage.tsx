import { Eye, EyeOff, LockKeyhole, UserRound } from 'lucide-react'
import { useState, type FormEvent } from 'react'
import { useTranslation } from 'react-i18next'
import { Link, useNavigate } from 'react-router'
import logo from '../../../assets/images/logo.png'
import dormitoryHero from '../../../assets/images/dormitory-login-hero-wide.png'
import { ROUTE_PATHS } from '../../../app/router/route.constants'
import { useAuthStore } from '../../../app/store/auth.store'
import { useAppStore } from '../../../app/store'

export function LoginPage() {
  const { t } = useTranslation()
  const navigate = useNavigate()
  const { login } = useAuthStore()
  const { notify } = useAppStore()
  const [username, setUsername] = useState('')
  const [password, setPassword] = useState('')
  const [rememberMe, setRememberMe] = useState(true)
  const [showPassword, setShowPassword] = useState(false)
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [errorMessage, setErrorMessage] = useState<string | null>(null)

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    if (isSubmitting) return
    if (!username.trim() || !password) {
      notify(t('auth.missingCredentials'), 'warning')
      return
    }

    setIsSubmitting(true)
    setErrorMessage(null)

    try {
      const response = await login({ username: username.trim(), password, rememberMe })
      const target =
        response.user.role === 'STUDENT' ? ROUTE_PATHS.studentRegisterDorm : ROUTE_PATHS.dashboard
      notify(t('auth.loginSuccess'), 'success')
      void navigate(target, { replace: true })
    } catch (error) {
      const message = error instanceof Error ? error.message : t('auth.loginFailed')
      setErrorMessage(message)
      notify(message, 'error')
    } finally {
      setIsSubmitting(false)
    }
  }

  return (
    <main className="relative h-full overflow-hidden bg-primary">
      <img src={dormitoryHero} alt="" className="absolute inset-0 h-full w-full object-cover" />
      <div className="bg-primary/25 absolute inset-0" />

      <div className="relative z-10 flex h-full w-full items-center p-3 sm:p-5">
        <aside className="absolute left-8 top-8 hidden max-w-sm text-left text-on-primary lg:block xl:left-12 xl:top-12">
          <div className="flex items-center gap-4">
            <img src={logo} alt="" className="h-16 w-16 shrink-0 object-contain xl:h-20 xl:w-20" />
            <h1 className="text-[24px] font-bold leading-tight tracking-tight xl:text-[28px]">
              {t('auth.heroTitle')}
            </h1>
          </div>
          <div className="mt-5 flex items-center gap-2 pl-20 xl:pl-24" aria-hidden="true">
            <span className="h-px w-10 bg-surface/80" />
            <span className="h-1.5 w-1.5 rounded-full bg-surface" />
          </div>
          <p className="mt-4 max-w-sm pl-20 text-sm leading-6 text-on-primary/90 xl:pl-24 xl:text-base">
            {t('auth.heroDescription')}
          </p>
        </aside>

        <section className="app-scrollbar mx-auto max-h-full w-full max-w-[500px] overflow-y-auto rounded-3xl border border-on-primary/60 bg-primary/35 text-on-primary shadow-2xl backdrop-blur-xl lg:ml-auto lg:mr-[6vw] xl:mr-[9vw]">
          <div className="flex min-h-[min(720px,calc(100vh-40px))] w-full flex-col px-6 py-7 sm:px-10 lg:px-12">
            <form className="my-auto w-full py-6" onSubmit={handleSubmit}>
              <div className="text-center">
                <div className="mx-auto mb-5 grid h-20 w-20 place-items-center rounded-full border border-on-primary/50 bg-primary/30 shadow-lg">
                  <img
                    src={logo}
                    alt={t('common.systemName')}
                    className="h-12 w-12 object-contain"
                  />
                </div>
                <h2 className="text-[28px] font-bold tracking-tight text-on-primary">
                  {t('auth.title')}
                </h2>
                <p className="mt-2 text-sm text-on-primary/75 sm:text-base">{t('auth.subtitle')}</p>
                <div className="mt-4 flex justify-center gap-1.5" aria-hidden="true">
                  <span className="h-1.5 w-1.5 rounded-full bg-surface/45" />
                  <span className="h-1.5 w-1.5 rounded-full bg-surface" />
                  <span className="h-1.5 w-1.5 rounded-full bg-surface/45" />
                </div>
              </div>

              <div className="mt-8 space-y-5">
                <label className="block" htmlFor="username">
                  <span className="mb-2.5 block text-sm font-semibold text-on-primary/90">
                    {t('auth.username')}
                  </span>
                  <div className="flex h-14 items-center rounded-xl border border-on-primary/65 bg-surface/10 px-4 transition focus-within:border-secondary focus-within:bg-surface/15">
                    <UserRound className="shrink-0 text-on-primary/80" size={19} />
                    <input
                      id="username"
                      className="login-input h-full w-full bg-transparent px-3 text-on-primary outline-none placeholder:text-on-primary/55"
                      autoComplete="username"
                      autoFocus
                      name="username"
                      placeholder={t('auth.usernamePlaceholder')}
                      required
                      value={username}
                      onChange={(event) => setUsername(event.target.value)}
                    />
                  </div>
                </label>

                <label className="block" htmlFor="password">
                  <span className="mb-2.5 block text-sm font-semibold text-on-primary/90">
                    {t('auth.password')}
                  </span>
                  <div className="flex h-14 items-center rounded-xl border border-on-primary/65 bg-surface/10 px-4 pr-2 transition focus-within:border-secondary focus-within:bg-surface/15">
                    <LockKeyhole className="shrink-0 text-on-primary/80" size={19} />
                    <input
                      id="password"
                      className="login-input h-full min-w-0 flex-1 bg-transparent px-3 text-on-primary outline-none placeholder:text-on-primary/55"
                      autoComplete="current-password"
                      name="password"
                      placeholder={t('auth.passwordPlaceholder')}
                      required
                      type={showPassword ? 'text' : 'password'}
                      value={password}
                      onChange={(event) => setPassword(event.target.value)}
                    />
                    <button
                      type="button"
                      aria-label={showPassword ? t('auth.hidePassword') : t('auth.showPassword')}
                      className="rounded-lg p-2 text-on-primary/80 transition hover:bg-surface/10 hover:text-on-primary"
                      onClick={() => setShowPassword((current) => !current)}
                    >
                      {showPassword ? <EyeOff size={21} /> : <Eye size={21} />}
                    </button>
                  </div>
                </label>
              </div>

              <div className="mt-5 flex items-center justify-between gap-3 text-sm font-medium">
                <label className="flex cursor-pointer items-center gap-2.5 text-on-primary/90">
                  <input
                    checked={rememberMe}
                    className="h-4 w-4 rounded border-on-primary/70 text-secondary focus:ring-secondary"
                    type="checkbox"
                    onChange={(event) => setRememberMe(event.target.checked)}
                  />
                  {t('auth.rememberMe')}
                </label>
                <Link
                  to={ROUTE_PATHS.forgotPassword}
                  className="font-semibold text-secondary transition hover:underline"
                >
                  {t('auth.forgotPassword')}
                </Link>
              </div>

              {errorMessage && (
                <div
                  role="alert"
                  className="soft-danger mt-5 rounded-xl px-4 py-3 text-sm font-medium"
                >
                  {errorMessage}
                </div>
              )}

              <button
                type="submit"
                disabled={isSubmitting}
                className="mt-7 inline-flex h-14 w-full items-center justify-center gap-2 rounded-xl bg-secondary px-5 text-base font-semibold text-primary shadow-lg transition hover:opacity-95 disabled:cursor-not-allowed disabled:opacity-60"
              >
                {isSubmitting && (
                  <span
                    className="h-4 w-4 animate-spin rounded-full border-2 border-current border-r-transparent"
                    aria-hidden="true"
                  />
                )}
                {isSubmitting ? t('auth.loggingIn') : t('auth.login')}
              </button>
            </form>
            <p className="mt-6 shrink-0 text-center text-[13px] text-on-primary/75 sm:text-sm">
              {t('auth.supportPrompt')}{' '}
              <span className="font-semibold text-secondary">{t('auth.supportAction')}</span>
            </p>
          </div>
        </section>
      </div>
    </main>
  )
}
