import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import './index.css'
import './modal-overlay.css'
import './dialog.css'
import './table-states.css'
import App from './App.tsx'
import { AppProvider } from './providers/AppProvider.tsx'
import './i18n'
import { PopupExitAnimator } from '../common/utils/popup-exit-animator'

// Hiệu ứng đóng cho popup, lớp nổi và menu sidebar trên toàn web.
PopupExitAnimator.install(
  '.mobile-overlay, .popup-overlay, .app-floating, .sidebar-account-menu, .sidebar-flyout, .sidebar-tooltip',
)

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <AppProvider>
      <App />
    </AppProvider>
  </StrictMode>,
)
