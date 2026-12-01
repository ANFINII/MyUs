import { useContext } from 'react'
import { UserContext, UserContextValue } from 'components/provider/UserProvider'

export function useUser(): UserContextValue {
  const context = useContext(UserContext)
  if (!context) throw new Error('useUser は UserProvider の中で使う')
  return context
}
