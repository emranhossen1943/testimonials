import { useQuery } from '@tanstack/react-query'
import { Navigate, useLocation } from 'react-router'
import { sessionQuery } from '../api/session'
import { AppLayout } from './AppLayout'
import { PasswordConfirmationProvider } from './PasswordConfirmationProvider'
import { Loading } from './ui'

/** The signed-in part of the app. If the API is down, the layout still shows, with a notice. */
export function RequireUser() {
  const { data, isPending } = useQuery(sessionQuery)
  const location = useLocation()

  if (isPending) return <Loading />
  if (data && !data.user) return <Navigate to={`/login?next=${encodeURIComponent(location.pathname + location.search)}`} replace />
  return (
    <PasswordConfirmationProvider>
      <AppLayout email={data?.user?.email} />
    </PasswordConfirmationProvider>
  )
}
