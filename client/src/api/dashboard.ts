import { keepPreviousData, queryOptions } from '@tanstack/react-query'
import { api } from './client'

export interface SpaceUsage {
  id: number
  title: string
  slug: string
  testimonials: number
}

export interface Dashboard {
  testimonials: number
  uniqueCustomers: number
  averageRating: number | null
  wallOfLove: number
  spaces: SpaceUsage[]
}

export type Density = 'Daily' | 'Weekly' | 'Monthly'

export interface ChartPoint {
  /** First day of the period, as a date without a time. */
  start: string
  count: number
}

export const dashboardQuery = (spaceId: string) =>
  queryOptions({
    queryKey: ['dashboard', spaceId],
    queryFn: () => api<Dashboard>(`/api/dashboard?spaceId=${spaceId}`),
    placeholderData: keepPreviousData,
  })

/** An empty `days` means all time. */
export const chartQuery = (spaceId: string, days: string, density: Density) =>
  queryOptions({
    queryKey: ['dashboard', spaceId, 'chart', days, density],
    queryFn: () => {
      const timeZone = Intl.DateTimeFormat().resolvedOptions().timeZone
      return api<ChartPoint[]>(`/api/dashboard/chart?${new URLSearchParams({ spaceId, days, density, timeZone })}`)
    },
    placeholderData: keepPreviousData,
  })
