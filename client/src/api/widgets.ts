import { queryOptions } from '@tanstack/react-query'
import { api } from './client'

export const layouts = ['Masonry', 'Carousel'] as const
export const animations = ['None', 'Fade', 'Slide'] as const

/** How an embed looks. */
export interface WidgetSettings {
  layout: (typeof layouts)[number]
  darkMode: boolean
  animation: (typeof animations)[number]
  /** As #RRGGBB. */
  backgroundColor: string
  showRating: boolean
}

export interface WidgetInput extends WidgetSettings {
  name: string
}

export interface Widget extends WidgetInput {
  id: string
}

export interface EmbedTestimonial {
  text: string
  rating: number | null
  customerName: string
  jobTitle: string | null
  company: string | null
  socialUrl: string | null
  photoUrl: string | null
}

export interface PublicWidget extends WidgetSettings {
  testimonials: EmbedTestimonial[]
}

export const widgetsPath = (spaceId: string) => `/api/spaces/${spaceId}/widgets`

export const widgetsQuery = (spaceId: string) =>
  queryOptions({ queryKey: ['widgets', spaceId], queryFn: () => api<Widget[]>(widgetsPath(spaceId)) })

/** The testimonials every widget of the space shows. */
export const wallOfLoveQuery = (spaceId: string) =>
  queryOptions({
    queryKey: ['widgets', spaceId, 'preview'],
    queryFn: () => api<EmbedTestimonial[]>(`${widgetsPath(spaceId)}/preview`),
    staleTime: 0, // The owner may come straight from the inbox.
  })
