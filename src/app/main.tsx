import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import './index.css'
import './modal-overlay.css'
import './table-states.css'
import App from './App.tsx'
import { AppProvider } from './providers/AppProvider.tsx'
import './i18n'

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <AppProvider>
      <App />
    </AppProvider>
  </StrictMode>,
)
