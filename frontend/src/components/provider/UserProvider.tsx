import { useState, createContext, useEffect, useCallback } from 'react'
import { useQueryClient } from '@tanstack/react-query'
import { getUserMe } from 'api/internal/user'
import { UserOut } from 'api/schema/user'
import { AudioBarColor, BarColor, SoundMode, PlayerColor } from 'utils/constants/enum'

export interface UserContextValue {
  user: UserOut
  resetUser: () => void
  updateUser: () => Promise<void>
}

export const UserContext = createContext<UserContextValue | undefined>(undefined)

const initUser = { avatar: '', ulid: '', nickname: '', barColor: BarColor.Blue, audioBarColor: AudioBarColor.Aurora, playerColor: PlayerColor.Default, soundMode: SoundMode.Off, isSearchTagShown: true, isActive: false, isStaff: false, isAiConnected: false, aiProviders: [] }

interface Props {
  children: React.ReactNode
}

export function UserProvider(props: Props): React.JSX.Element {
  const { children } = props

  const queryClient = useQueryClient()
  const [user, setUser] = useState<UserOut>(initUser)

  const updateUser = useCallback(async () => {
    const ret = await getUserMe()
    if (ret.isErr()) return setUser(initUser)
    setUser(ret.value)
  }, [])

  useEffect(() => {
    const fetchUser = async () => {
      await updateUser()
    }

    fetchUser()
  }, [updateUser])

  const resetUser = () => {
    queryClient.clear()
    setUser(initUser)
    window.addEventListener('pageshow', (e) => {
      if (e.persisted) window.location.reload()
    })
  }

  const value = { user, resetUser, updateUser }
  return <UserContext.Provider value={value}>{children}</UserContext.Provider>
}
