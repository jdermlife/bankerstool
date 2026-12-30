import { useState } from 'react'
import { useAutosaveDraft } from '../../../autosave/useAutosaveDraft'

export function useFraudDraft<T>(userId: string, key: string, initial: T) {
  const [value, setValue] = useState<T>(initial)
  useAutosaveDraft({
    scope: 'fraud-simulation',
    entityKey: userId + '-' + key,
    defaults: initial,
    value,
    onHydrate: setValue,
  })
  return [value, setValue] as const
}
