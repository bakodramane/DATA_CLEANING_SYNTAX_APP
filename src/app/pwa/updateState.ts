// A new version waits until the analyst asks for it.
import { useSyncExternalStore } from 'react'

export type UpdateState = 'none' | 'ready' | 'elsewhere'

let state: UpdateState = 'none'
let accept: () => void = () => undefined
const listeners = new Set<() => void>()

export function setUpdate(next: UpdateState, action: () => void) {
  state = next
  accept = action
  listeners.forEach((listener) => listener())
}

export const acceptUpdate = () => accept()

export function useUpdateState(): UpdateState {
  return useSyncExternalStore(
    (listener) => {
      listeners.add(listener)
      return () => listeners.delete(listener)
    },
    () => state,
  )
}
