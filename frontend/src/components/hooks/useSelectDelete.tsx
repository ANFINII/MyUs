import { useState } from 'react'
import { useQueryClient } from '@tanstack/react-query'
import { ApiOut, errorMessage } from 'lib/error'
import { Fetch, FetchError } from 'utils/constants/enum'
import { useRouter } from 'components/hooks/useRouter'
import { useToast } from 'components/hooks/useToast'

interface OutProps {
  isDeleting: boolean
  selectedKeys: Set<string>
  handleSelect: (keys: Set<string>) => void
  handleClear: () => void
  handleDelete: () => Promise<boolean>
}

export function useSelectDelete(queryKey: readonly string[], onDelete: (ulids: string[]) => Promise<ApiOut<unknown>>): OutProps {
  const router = useRouter()
  const queryClient = useQueryClient()
  const { handleToast } = useToast()
  const [isDeleting, setIsDeleting] = useState<boolean>(false)
  const [selectedKeys, setSelectedKeys] = useState<Set<string>>(new Set())
  const query = JSON.stringify(router.query)
  const [prevQuery, setPrevQuery] = useState<string>(query)

  const handleSelect = (keys: Set<string>) => setSelectedKeys(keys)
  const handleClear = () => setSelectedKeys(new Set())

  if (prevQuery !== query) {
    setPrevQuery(query)
    handleClear()
  }

  const handleDelete = async () => {
    const ulids = Array.from(selectedKeys)
    if (ulids.length === 0) return false

    setIsDeleting(true)
    const ret = await onDelete(ulids)
    if (ret.isErr()) {
      setIsDeleting(false)
      handleToast(errorMessage(ret.error, FetchError.Delete), true)
      return false
    }
    await queryClient.invalidateQueries({ queryKey })
    handleClear()
    setIsDeleting(false)
    handleToast(Fetch.Delete, false)
    return true
  }

  return { isDeleting, selectedKeys, handleSelect, handleClear, handleDelete }
}
