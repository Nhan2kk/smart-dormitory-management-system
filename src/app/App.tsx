import { AppRouter } from './router'
import { SystemToast } from '../common/components'
import { useAppStore } from './store'

function App() {
  const { toast, dismissToast } = useAppStore()
  return (
    <>
      <AppRouter />
      <SystemToast toast={toast} onDismiss={dismissToast} />
    </>
  )
}
export default App
