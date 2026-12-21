import { createContext, useContext } from 'react'
import { ApiError } from '../api/client'

export const PasswordConfirmationContext = createContext<() => Promise<void>>(() => Promise.reject(new Error('No provider')))

/** Thrown when the person closes the password dialog. */
export class CancelledError extends Error {}

/** Runs an action and, if the API wants the password confirmed first, asks for it and runs the action again. */
export function useConfirmedAction() {
  const askForPassword = useContext(PasswordConfirmationContext)
  return async <T,>(action: () => Promise<T>): Promise<T> => {
    try {
      return await action()
    } catch (error) {
      if (!(error instanceof ApiError) || error.code !== 'password_confirmation_required') throw error
      await askForPassword()
      return action()
    }
  }
}
