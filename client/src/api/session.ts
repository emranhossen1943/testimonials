import { queryOptions } from '@tanstack/react-query'
import { api } from './client'

export interface User {
  email: string
}

export const sessionQuery = queryOptions({
  queryKey: ['session'],
  queryFn: () => api<{ user: User | null }>('/api/auth/me'),
  staleTime: 60_000,
})
