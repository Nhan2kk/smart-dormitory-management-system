import { createContext, useContext } from 'react'
import type { AppStore } from '../../common/types'
export const AppStoreContext = createContext<AppStore | null>(null)
export function useAppStore() {
  const store = useContext(AppStoreContext)
  if (!store) throw new Error('useAppStore phải được dùng bên trong AppProvider')
  return store
}
