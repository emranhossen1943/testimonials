import { queryOptions } from '@tanstack/react-query'
import { api } from './client'

export const themes = ['Light', 'Dark', 'Sunset', 'Ocean'] as const
export type Theme = (typeof themes)[number]
export type FieldSetting = 'Off' | 'Optional' | 'Required'

/** What the public page needs to know about a space. */
export interface CollectionSettings {
  title: string
  subtitle: string | null
  ask: string
  theme: Theme
  collectRating: boolean
  jobTitleField: FieldSetting
  companyField: FieldSetting
  socialLinkField: FieldSetting
  photoField: FieldSetting
}

export interface Space extends CollectionSettings {
  id: number
  slug: string
  createdAt: string
}

export type SpaceInput = CollectionSettings & { slug?: string }

export interface Plan {
  name: 'Free' | 'Pro'
  spaceLimit: number
  testimonialLimit: number
  spacesUsed: number
}

export const spacesQuery = queryOptions({ queryKey: ['spaces'], queryFn: () => api<Space[]>('/api/spaces') })
export const spaceQuery = (id: string) =>
  queryOptions({ queryKey: ['spaces', id], queryFn: () => api<Space>(`/api/spaces/${id}`) })
export const planQuery = queryOptions({ queryKey: ['plan'], queryFn: () => api<Plan>('/api/plan') })

export const publicLink = (slug: string) => `${window.location.origin}/s/${slug}`
