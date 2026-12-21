import { queryOptions } from '@tanstack/react-query'
import { api } from './client'

export const healthQuery = queryOptions({
  queryKey: ['health'],
  queryFn: () => api<{ status: string }>('/api/health'),
  retry: false,
})
