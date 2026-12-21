import { useQuery, useQueryClient } from '@tanstack/react-query'
import { healthQuery } from '../api/health'

export function ApiStatusNotice() {
  const { isError, isFetching, refetch } = useQuery(healthQuery)
  const queryClient = useQueryClient()
  if (!isError) return null

  const retry = async () => {
    // Once the server is back, everything that failed meanwhile is loaded again.
    if ((await refetch()).isSuccess) await queryClient.invalidateQueries()
  }

  return (
    <div role="alert" className="flex flex-wrap items-center gap-x-4 gap-y-2 bg-notice-soft px-4 py-3 text-sm text-notice sm:px-8">
      <p>We can't reach the server right now, so your data can't be loaded or saved.</p>
      <button type="button" className="font-semibold underline" disabled={isFetching} onClick={() => void retry()}>
        {isFetching ? 'Checking…' : 'Try again'}
      </button>
    </div>
  )
}
