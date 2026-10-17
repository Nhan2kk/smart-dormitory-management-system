import { AppRouter } from './router'
import { SystemToast } from '../common/components'
import { useAppStore } from './store'

function App() {
  const { toasts, dismissToast } = useAppStore()
  return (
    <>
      <AppRouter />
      <SystemToast toasts={toasts} onDismiss={dismissToast} />
    </>
  )
}
export default App
