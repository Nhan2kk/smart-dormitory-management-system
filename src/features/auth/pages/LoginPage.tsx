import { Eye, EyeOff, Headset, LockKeyhole, UserRound } from 'lucide-react'
import { useState, type FormEvent } from 'react'
import { useTranslation } from 'react-i18next'
import { Link, useNavigate } from 'react-router'
import logo from '../../../assets/images/logo.png'
import campusBackground from '../../../assets/images/dormitory-login-campus.webp'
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

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    if (isSubmitting) return
    if (!username.trim() || !password) {
      notify(t('auth.missingCredentials'), 'warning')
      return
    }

    setIsSubmitting(true)

    try {
      const response = await login({ username: username.trim(), password, rememberMe })
      const target =
        response.user.role === 'STUDENT' ? ROUTE_PATHS.studentRegisterDorm : ROUTE_PATHS.dashboard
      notify(t('auth.loginSuccess'), 'success')
      void navigate(target, { replace: true })
    } catch (error) {
      const message = error instanceof Error ? error.message : t('auth.loginFailed')
      notify(message, 'error')
    } finally {
      setIsSubmitting(false)
    }
  }

  return (
    // `system-accent`: màu chủ đạo (vòng logo, nút, liên kết, ô đang nhập) theo màu hệ thống người dùng chọn.
    <main className="system-accent login-page relative h-full overflow-hidden">
      {/* Tranh khuôn viên (đã có sẵn sinh viên, sách, laptop, sóng và hàng tòa nhà ở chân trang).
          Giữ phần dưới khi màn hình rộng/thấp làm ảnh bị cắt, để không mất hai sinh viên và cụm đồ vật. */}
      <img
        src={campusBackground}
        alt=""
        className="absolute inset-0 h-full w-full object-cover object-[50%_80%]"
      />
      {/* Phủ nhẹ góc trên trái để tiêu đề trắng dễ đọc trên nền trời. */}
      <div className="login-hero-tint absolute inset-0" />

      <div className="relative z-10 flex h-full w-full items-center p-3 sm:p-5">
        {/* Chỉ hiện khi đủ rộng để không bị thẻ đăng nhập che. */}
        {/* Vị trí theo thiết kế: lệch vào trong để không đè chùm lá ở góc trên trái của ảnh nền. */}
        <aside className="absolute top-[7%] left-[8.5%] hidden max-w-lg text-left text-white xl:block">

          <div className="flex items-center gap-4">
            <img src={logo} alt="" className="h-16 w-16 shrink-0 object-contain xl:h-20 xl:w-20" />
            <span className="h-14 w-px shrink-0 bg-white/70" aria-hidden="true" />
            <h1 className="login-hero-title text-[30px] leading-tight font-extrabold tracking-tight whitespace-pre-line uppercase">
              {t('auth.heroTitle')}
            </h1>
          </div>
          <span className="login-hero-bar mt-6 block h-1.5 w-16 rounded-full" aria-hidden="true" />
          <p className="login-hero-title mt-4 max-w-lg text-sm leading-6 text-white xl:text-base">
            {t('auth.heroDescription')}
          </p>
        </aside>

        <section className="login-card app-scrollbar mx-auto max-h-full w-full max-w-[560px] overflow-x-hidden overflow-y-auto rounded-[32px] border backdrop-blur-2xl lg:mr-[6vw] lg:ml-auto xl:mr-[7vw]">
          <div className="flex min-h-[min(720px,calc(100vh-40px))] w-full flex-col px-6 py-7 sm:px-10 lg:px-12">
            <form className="my-auto w-full py-6" onSubmit={handleSubmit}>
              <div className="text-center">
                <div className="login-logo-badge mx-auto mb-5 grid h-16 w-16 place-items-center rounded-2xl">
                  <img src={logo} alt={t('common.systemName')} className="h-10 w-10 object-contain" />
                </div>
                <h2 className="text-app text-[28px] font-extrabold tracking-tight sm:text-[32px]">
                  {t('auth.title')}
                </h2>
                <p className="text-app-muted mt-2 text-sm sm:text-base">{t('auth.subtitle')}</p>
              </div>

              <div className="mt-8 space-y-5">
                <label className="block" htmlFor="username">
                  <span className="text-app mb-2 block text-sm font-semibold">
                    {t('auth.username')}
                  </span>
                  <div className="login-field flex h-14 items-center rounded-xl border px-4">
                    <UserRound className="text-app-muted shrink-0" size={19} />
                    <input
                      id="username"
                      className="login-input text-app h-full w-full bg-transparent px-3 outline-none"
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
                  <span className="text-app mb-2 block text-sm font-semibold">
                    {t('auth.password')}
                  </span>
                  <div className="login-field flex h-14 items-center rounded-xl border px-4 pr-2">
                    <LockKeyhole className="text-app-muted shrink-0" size={19} />
                    <input
                      id="password"
                      className="login-input text-app h-full min-w-0 flex-1 bg-transparent px-3 outline-none"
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
                      className="text-app-muted hover:text-primary rounded-lg p-2 transition"
                      onClick={() => setShowPassword((current) => !current)}
                    >
                      {showPassword ? <EyeOff size={21} /> : <Eye size={21} />}
                    </button>
                  </div>
                </label>
              </div>

              <div className="mt-5 flex items-center justify-between gap-3 text-sm font-medium">
                <label className="text-app flex cursor-pointer items-center gap-2.5">
                  <input
                    checked={rememberMe}
                    className="login-checkbox h-[18px] w-[18px] cursor-pointer rounded"
                    type="checkbox"
                    onChange={(event) => setRememberMe(event.target.checked)}
                  />
                  {t('auth.rememberMe')}
                </label>
                <Link
                  to={ROUTE_PATHS.forgotPassword}
                  className="text-primary font-semibold transition hover:underline"
                >
                  {t('auth.forgotPassword')}
                </Link>
              </div>

              <button
                type="submit"
                disabled={isSubmitting}
                className="login-submit mt-7 inline-flex h-14 w-full items-center justify-center gap-2 rounded-xl px-5 text-base font-semibold transition disabled:cursor-not-allowed disabled:opacity-60"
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
            <p className="border-app-border text-app-muted mt-6 flex shrink-0 items-center justify-center gap-2 border-t pt-5 text-center text-[13px] sm:text-sm">
              <Headset size={18} className="text-app shrink-0" aria-hidden="true" />
              <span>
                {t('auth.supportPrompt')}{' '}
                <span className="text-primary font-semibold">{t('auth.supportAction')}</span>
              </span>
            </p>
          </div>
        </section>
      </div>
    </main>
  )
}
