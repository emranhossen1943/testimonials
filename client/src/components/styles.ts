const buttonStyles = {
  primary: 'bg-brand text-white hover:bg-brand-strong',
  secondary: 'border border-line bg-surface hover:border-muted',
  danger: 'bg-danger text-white hover:brightness-90',
  quiet: 'text-brand hover:bg-brand-soft',
}

export type ButtonStyle = keyof typeof buttonStyles

/** Classes for a link that looks like a button. */
export const buttonClass = (style: ButtonStyle = 'primary') =>
  `inline-flex min-h-11 items-center justify-center gap-2 rounded-md px-4 font-semibold transition-colors disabled:cursor-not-allowed disabled:opacity-60 ${buttonStyles[style]}`
