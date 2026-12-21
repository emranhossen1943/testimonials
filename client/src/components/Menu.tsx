import { useEffect, useRef, useState } from 'react'
import { MoreIcon } from './icons'

export interface MenuItem {
  label: string
  danger?: boolean
  onSelect: () => void
}

/** The ⋯ button with more actions. Arrow keys move, Escape closes. */
export function Menu({ label, items }: { label: string; items: MenuItem[] }) {
  const [open, setOpen] = useState(false)
  const root = useRef<HTMLDivElement>(null)
  const trigger = useRef<HTMLButtonElement>(null)

  useEffect(() => {
    if (open) root.current?.querySelector<HTMLElement>('[role=menuitem]')?.focus()
  }, [open])

  const move = (step: number) => {
    const options = [...(root.current?.querySelectorAll<HTMLElement>('[role=menuitem]') ?? [])]
    const current = options.indexOf(document.activeElement as HTMLElement)
    options[(current + step + options.length) % options.length]?.focus()
  }

  return (
    <div
      ref={root}
      className="relative"
      onBlur={(event) => !event.currentTarget.contains(event.relatedTarget) && setOpen(false)}
      onKeyDown={(event) => {
        if (!open) return
        if (event.key === 'Escape') {
          setOpen(false)
          trigger.current?.focus()
        }
        if (event.key === 'ArrowDown' || event.key === 'ArrowUp') {
          event.preventDefault()
          move(event.key === 'ArrowDown' ? 1 : -1)
        }
      }}
    >
      <button ref={trigger} type="button" aria-haspopup="menu" aria-expanded={open} aria-label={label} className="grid size-11 place-items-center rounded-md text-muted hover:bg-canvas hover:text-ink" onClick={() => setOpen(!open)}>
        <MoreIcon />
      </button>
      {open && (
        <div role="menu" aria-label={label} className="absolute right-0 z-10 mt-1 w-52 rounded-md border border-line bg-surface p-1 shadow-lg">
          {items.map((item) => (
            <button
              key={item.label}
              type="button"
              role="menuitem"
              className={`block min-h-11 w-full rounded px-3 text-left hover:bg-canvas ${item.danger ? 'text-danger' : ''}`}
              onClick={() => {
                setOpen(false)
                trigger.current?.focus()
                item.onSelect()
              }}
            >
              {item.label}
            </button>
          ))}
        </div>
      )}
    </div>
  )
}
