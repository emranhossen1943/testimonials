import type { CSSProperties } from 'react'
import type { Theme } from '../../api/spaces'

interface Colors {
  page: string
  card: string
  text: string
  muted: string
  line: string
  accent: string
  onAccent: string
}

const colors: Record<Theme, Colors> = {
  Light: { page: '#eef1f6', card: '#ffffff', text: '#111827', muted: '#566072', line: '#ccd3df', accent: '#4338ca', onAccent: '#ffffff' },
  Dark: { page: '#0b1220', card: '#162033', text: '#f1f5f9', muted: '#a3b1c6', line: '#3a4a63', accent: '#38bdf8', onAccent: '#082032' },
  Sunset: { page: '#fde3cf', card: '#fffaf5', text: '#431407', muted: '#8a4b2d', line: '#ecc3a5', accent: '#c2410c', onAccent: '#ffffff' },
  Ocean: { page: '#c9ebf2', card: '#f6fdff', text: '#083344', muted: '#35616f', line: '#a5d3de', accent: '#0e7490', onAccent: '#ffffff' },
}

/** CSS variables for a theme. The collection page only uses these colours. */
export function themeStyle(theme: Theme): CSSProperties {
  const c = colors[theme]
  return {
    '--c-page': c.page,
    '--c-card': c.card,
    '--c-text': c.text,
    '--c-muted': c.muted,
    '--c-line': c.line,
    '--c-accent': c.accent,
    '--c-on-accent': c.onAccent,
    colorScheme: theme === 'Dark' ? 'dark' : 'light',
  } as CSSProperties
}

export const themeSwatch = (theme: Theme) => colors[theme]
