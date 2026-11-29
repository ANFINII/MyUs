import { useState, createContext, useEffect, useCallback } from 'react'
import { useQueryClient } from '@tanstack/react-query'
import { UserMe } from 'types/internal/user'
import { getUser } from 'api/internal/user'
import { BarColor, PlayerColor } from 'utils/constants/enum'

export interface UserContextType {
  user: UserMe
  resetUser: () => void
  updateUser: () => Promise<void>
}

export const UserContext = createContext<UserContextType | undefined>(undefined)

const initUser = { avatar: '', ulid: '', nickname: '', barColor: BarColor.Default, playerColor: PlayerColor.Default, isActive: false, isStaff: false, isVideoAdOff: false, isAiConnected: false }

interface Props {
  children: React.ReactNode
}

export function UserProvider(props: Props): React.JSX.Element {
  const { children } = props

  const queryClient = useQueryClient()
  const [user, setUser] = useState<UserMe>(initUser)

  const resetUser = useCallback(() => {
    queryClient.clear()
    setUser(initUser)
  }, [queryClient])

  const updateUser = useCallback(async () => {
    const ret = await getUser()
    if (ret.isErr()) return setUser(initUser)
    setUser(ret.value)
  }, [])

  useEffect(() => {
    const fetchUser = async () => {
      await updateUser()
    }
    fetchUser()
  }, [updateUser])

  const value = { user, resetUser, updateUser }
  return <UserContext.Provider value={value}>{children}</UserContext.Provider>
}
