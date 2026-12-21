import { useEffect, useId, useRef, type ButtonHTMLAttributes, type InputHTMLAttributes, type ReactNode, type TextareaHTMLAttributes } from 'react'
import { ApiError } from '../api/client'
import { buttonClass, type ButtonStyle } from './styles'

interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  look?: ButtonStyle
  busy?: boolean
}

export function Button({ look = 'primary', busy = false, type = 'button', className = '', disabled, ...props }: ButtonProps) {
  return <button type={type} className={`${buttonClass(look)} ${className}`} disabled={disabled || busy} aria-busy={busy} {...props} />
}

const inputClass =
  'mt-1 block min-h-11 w-full rounded-md border border-line bg-surface px-3 py-2 text-ink aria-invalid:border-danger'

interface FieldProps {
  label: string
  hint?: string
  error?: string
}

function FieldFrame({ id, label, hint, error, optional, children }: FieldProps & { id: string; optional: boolean; children: ReactNode }) {
  return (
    <div>
      <label htmlFor={id} className="font-medium">
        {label}
        {optional && <span className="font-normal text-muted"> (optional)</span>}
      </label>
      {children}
      {hint && !error && <p id={`${id}-note`} className="mt-1 text-sm text-muted">{hint}</p>}
      {error && <p id={`${id}-note`} className="mt-1 text-sm text-danger">{error}</p>}
    </div>
  )
}

export function TextField({ label, hint, error, required = true, ...props }: FieldProps & InputHTMLAttributes<HTMLInputElement>) {
  const id = useId()
  return (
    <FieldFrame id={id} label={label} hint={hint} error={error} optional={!required}>
      <input id={id} className={inputClass} required={required} aria-invalid={!!error} aria-describedby={hint || error ? `${id}-note` : undefined} {...props} />
    </FieldFrame>
  )
}

export function TextArea({ label, hint, error, required = true, ...props }: FieldProps & TextareaHTMLAttributes<HTMLTextAreaElement>) {
  const id = useId()
  return (
    <FieldFrame id={id} label={label} hint={hint} error={error} optional={!required}>
      <textarea id={id} rows={4} className={inputClass} required={required} aria-invalid={!!error} aria-describedby={hint || error ? `${id}-note` : undefined} {...props} />
    </FieldFrame>
  )
}

export function Checkbox({ label, ...props }: { label: ReactNode } & InputHTMLAttributes<HTMLInputElement>) {
  return (
    <label className="flex min-h-11 items-center gap-3">
      <input type="checkbox" className="size-5 shrink-0 accent-brand" {...props} />
      <span>{label}</span>
    </label>
  )
}

/** The message of a failed action, unless it belongs to a field that already shows it. */
export function FormError({ error, fields = [] }: { error: unknown; fields?: string[] }) {
  if (!error) return null
  if (error instanceof ApiError && Object.keys(error.fields).some((name) => fields.includes(name))) return null
  return (
    <p role="alert" className="rounded-md bg-danger-soft px-4 py-3 text-danger">
      {error instanceof Error ? error.message : 'Something went wrong. Please try again.'}
    </p>
  )
}

export function Card({ title, children, className = '' }: { title?: string; children: ReactNode; className?: string }) {
  return (
    <section className={`rounded-lg border border-line bg-surface p-5 sm:p-6 ${className}`}>
      {title && <h2 className="mb-4 text-lg font-semibold">{title}</h2>}
      {children}
    </section>
  )
}

export function PageHeader({ title, intro, actions }: { title: string; intro?: ReactNode; actions?: ReactNode }) {
  return (
    <div className="mb-8 flex flex-wrap items-start justify-between gap-4">
      <div className="min-w-0">
        <h1 className="text-2xl font-semibold wrap-break-word">{title}</h1>
        {intro && <p className="mt-1 text-muted">{intro}</p>}
      </div>
      {actions && <div className="flex flex-wrap gap-3">{actions}</div>}
    </div>
  )
}

export function Loading() {
  return <p role="status" className="py-10 text-center text-muted">Loading…</p>
}

/** A modal dialog. The browser traps focus in it, closes it on Escape and returns focus afterwards. */
export function Dialog({ title, onClose, children }: { title: string; onClose: () => void; children: ReactNode }) {
  const ref = useRef<HTMLDialogElement>(null)
  const titleId = useId()
  useEffect(() => {
    const dialog = ref.current
    dialog?.showModal()
    return () => dialog?.close()
  }, [])
  return (
    <dialog
      ref={ref}
      aria-labelledby={titleId}
      onCancel={(event) => {
        event.preventDefault()
        onClose()
      }}
      className="m-auto w-[min(32rem,calc(100vw-2rem))] rounded-lg bg-surface p-6 text-ink backdrop:bg-ink/50"
    >
      <h2 id={titleId} className="mb-4 text-lg font-semibold">{title}</h2>
      {children}
    </dialog>
  )
}

export function ConfirmDialog(props: {
  title: string
  children: ReactNode
  action: string
  busy: boolean
  error: unknown
  onConfirm: () => void
  onClose: () => void
}) {
  return (
    <Dialog title={props.title} onClose={props.onClose}>
      <div className="space-y-4">
        <div>{props.children}</div>
        <FormError error={props.error} />
        <div className="flex justify-end gap-3">
          <Button look="secondary" onClick={props.onClose}>Cancel</Button>
          <Button look="danger" busy={props.busy} onClick={props.onConfirm}>{props.action}</Button>
        </div>
      </div>
    </Dialog>
  )
}
