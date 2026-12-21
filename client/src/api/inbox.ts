export const inboxFilters = ['All', 'Favorites', 'WallOfLove', 'Hidden'] as const
export type InboxFilter = (typeof inboxFilters)[number]

export interface Testimonial {
  id: number
  text: string
  rating: number | null
  customerName: string
  customerEmail: string
  jobTitle: string | null
  company: string | null
  socialUrl: string | null
  photoUrl: string | null
  consentToShare: boolean
  isFavorite: boolean
  isOnWallOfLove: boolean
  isHidden: boolean
  createdAt: string
}

export interface InboxPage {
  items: Testimonial[]
  total: number
}

export type Flags = Partial<Pick<Testimonial, 'isFavorite' | 'isOnWallOfLove' | 'isHidden'>>

export type TestimonialInput = Pick<Testimonial, 'text' | 'rating' | 'customerName' | 'jobTitle' | 'company' | 'socialUrl'>
