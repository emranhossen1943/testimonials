import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { useState } from 'react'
import { Link, useParams } from 'react-router'
import { api, fieldErrors } from '../../api/client'
import { spaceQuery } from '../../api/spaces'
import { animations, layouts, wallOfLoveQuery, widgetsPath, widgetsQuery, type Widget, type WidgetInput } from '../../api/widgets'
import { CopyButton } from '../../components/CopyButton'
import { EmbedView } from '../../components/embed/EmbedView'
import { Button, Card, Checkbox, ConfirmDialog, FormError, Loading, PageHeader, TextField } from '../../components/ui'
import { usePageTitle } from '../../usePageTitle'

const newWidget: WidgetInput = {
  name: '',
  layout: 'Masonry',
  darkMode: false,
  animation: 'Fade',
  backgroundColor: '#f4f6f5',
  showRating: true,
}

export function EmbedBuilderPage() {
  usePageTitle('Embed')
  const { id = '' } = useParams()
  const queryClient = useQueryClient()
  const { data: space, error } = useQuery(spaceQuery(id))
  const { data: widgets, error: listError } = useQuery(widgetsQuery(id))
  const [chosen, setChosen] = useState<string>()
  const [deleting, setDeleting] = useState<Widget>()

  const remove = useMutation({
    mutationFn: (widget: Widget) => api(`${widgetsPath(id)}/${widget.id}`, 'DELETE'),
    onSuccess: async (_, removed) => {
      queryClient.setQueryData(widgetsQuery(id).queryKey, (list) => list?.filter((widget) => widget.id !== removed.id))
      setDeleting(undefined)
      await queryClient.invalidateQueries({ queryKey: ['widgets', id] })
    },
  })

  if (!space || !widgets) return error || listError ? <FormError error={error ?? listError} /> : <Loading />

  // The newest widget is open until the owner picks another one or starts a new one.
  const open = chosen === 'new' ? undefined : (widgets.find((widget) => widget.id === chosen) ?? widgets.at(0))

  return (
    <>
      <PageHeader
        title={`Embed ${space.title}`}
        intro="Show your wall of love on any website. Changes you save here appear there by themselves."
        actions={widgets.length > 0 && <Button look="secondary" onClick={() => setChosen('new')}>New widget</Button>}
      />
      {widgets.length > 0 && (
        <ul aria-label="Widgets" className="mb-8 divide-y divide-line rounded-lg border border-line bg-surface">
          {widgets.map((widget) => (
            <li key={widget.id} className={`flex flex-wrap items-center justify-between gap-x-4 px-5 py-2 ${widget === open ? 'bg-brand-soft' : ''}`}>
              <span className="min-w-0 wrap-break-word"><span className="font-semibold">{widget.name}</span> <span className="text-muted">{widget.layout}</span></span>
              <span className="-mx-4 flex">
                <Button look="quiet" aria-label={`Edit ${widget.name}`} aria-pressed={widget === open} onClick={() => setChosen(widget.id)}>Edit</Button>
                <Button look="quiet" aria-label={`Delete ${widget.name}`} onClick={() => setDeleting(widget)}>Delete</Button>
              </span>
            </li>
          ))}
        </ul>
      )}
      <WidgetEditor key={open?.id ?? 'new'} spaceId={id} widget={open} onCreated={(widget) => setChosen(widget.id)} />
      {deleting && (
        <ConfirmDialog
          title={`Delete ${deleting.name}?`}
          action="Delete widget"
          busy={remove.isPending}
          error={remove.error}
          onConfirm={() => remove.mutate(deleting)}
          onClose={() => {
            setDeleting(undefined)
            remove.reset()
          }}
        >
          <p>It disappears from every page that uses its code. You can't undo this.</p>
        </ConfirmDialog>
      )}
    </>
  )
}

function WidgetEditor({ spaceId, widget, onCreated }: { spaceId: string; widget?: Widget; onCreated: (widget: Widget) => void }) {
  const queryClient = useQueryClient()
  const { data: testimonials, error: previewError } = useQuery(wallOfLoveQuery(spaceId))
  const saved: WidgetInput = widget ?? newWidget
  const [settings, setSettings] = useState(saved)
  const set = (changes: Partial<WidgetInput>) => setSettings((current) => ({ ...current, ...changes }))
  const changed = (Object.keys(newWidget) as (keyof WidgetInput)[]).some((key) => settings[key] !== saved[key])

  const save = useMutation({
    mutationFn: (input: WidgetInput) =>
      widget ? api<Widget>(`${widgetsPath(spaceId)}/${widget.id}`, 'PUT', input) : api<Widget>(widgetsPath(spaceId), 'POST', input),
    onSuccess: (result) => {
      queryClient.setQueryData(widgetsQuery(spaceId).queryKey, (list = []) =>
        widget ? list.map((item) => (item.id === result.id ? result : item)) : [result, ...list],
      )
      if (widget) setSettings(result)
      else onCreated(result)
    },
  })
  const errors = fieldErrors(save.error)

  return (
    <div className="grid items-start gap-8 lg:grid-cols-[18rem_minmax(0,1fr)]">
      <form
        className="min-w-0"
        onSubmit={(event) => {
          event.preventDefault()
          save.mutate(settings)
        }}
      >
        <Card title={widget ? 'Settings' : 'New widget'}>
          <div className="space-y-5">
            <TextField label="Name" maxLength={60} placeholder="Homepage grid" hint="Only you see this." value={settings.name} onChange={(event) => set({ name: event.target.value })} error={errors.name} />
            <Choice label="Layout" options={layouts} value={settings.layout} onChange={(layout) => set({ layout })} />
            <Choice label="Animation" options={animations} value={settings.animation} onChange={(animation) => set({ animation })} />
            <label className="flex min-h-11 items-center justify-between gap-3 font-medium">
              Background
              <span className="flex items-center gap-3 font-mono text-sm font-normal text-muted">
                {settings.backgroundColor}
                <input type="color" className="h-11 w-14 cursor-pointer rounded-md border border-line bg-surface p-1" value={settings.backgroundColor} onChange={(event) => set({ backgroundColor: event.target.value })} />
              </span>
            </label>
            <div>
              <Checkbox label="Dark mode" checked={settings.darkMode} onChange={(event) => set({ darkMode: event.target.checked })} />
              <Checkbox label="Show star rating" checked={settings.showRating} onChange={(event) => set({ showRating: event.target.checked })} />
            </div>
            <FormError error={save.error} fields={['name']} />
            <Button type="submit" className="w-full" busy={save.isPending}>{widget ? 'Save changes' : 'Create widget'}</Button>
            {widget && (
              <p role="status" className="text-sm text-muted">
                {changed ? "Your websites don't show these changes until you save." : save.isSuccess && 'Saved. Your websites show this the next time they load.'}
              </p>
            )}
          </div>
        </Card>
      </form>

      <div className="min-w-0 space-y-8">
        <section aria-label="Preview">
          <h2 className="mb-3 font-semibold">Preview</h2>
          {testimonials?.length === 0 ? (
            <div className="rounded-lg border border-dashed border-muted px-6 py-12 text-center">
              <h3 className="text-lg font-semibold">Your wall of love is empty</h3>
              <p className="mx-auto mt-2 max-w-md text-muted">Go to <Link to="../inbox" relative="path" className="font-semibold text-brand underline">this space's inbox</Link> and click the heart on the testimonials you want to show. They appear here and in your embeds.</p>
            </div>
          ) : testimonials ? (
            <div className="max-h-[80vh] overflow-y-auto rounded-lg border border-line">
              <EmbedView settings={settings} testimonials={testimonials} />
            </div>
          ) : previewError ? <FormError error={previewError} /> : <Loading />}
        </section>
        {widget && <Snippets id={widget.id} />}
      </div>
    </div>
  )
}

function Snippets({ id }: { id: string }) {
  const { origin } = window.location
  const script = `<script async src="${origin}/embed.js" data-widget="${id}"></script>`
  const iframe = `<iframe src="${origin}/embed/${id}" title="Customer testimonials" width="100%" height="600" style="border:0" loading="lazy"></iframe>`
  return (
    <Card title="Put it on your website">
      <div className="space-y-6">
        <Snippet code={script} label="Copy script">Paste this where the testimonials should appear. It adjusts its height to fit.</Snippet>
        <Snippet code={iframe} label="Copy iframe">For website builders that don't allow scripts. Change the height if your testimonials need more room.</Snippet>
      </div>
    </Card>
  )
}

function Snippet({ code, label, children }: { code: string; label: string; children: string }) {
  return (
    <div>
      <p>{children}</p>
      <pre className="my-3 rounded-md bg-canvas p-4 text-sm break-all whitespace-pre-wrap select-all"><code>{code}</code></pre>
      <CopyButton text={code} label={label} />
    </div>
  )
}

interface ChoiceProps<T extends string> {
  label: string
  options: readonly T[]
  value: T
  onChange: (value: T) => void
}

/** Radio buttons that look like one segmented control. */
function Choice<T extends string>({ label, options, value, onChange }: ChoiceProps<T>) {
  return (
    <fieldset>
      <legend className="mb-1 font-medium">{label}</legend>
      <div className="flex rounded-md border border-line">
        {options.map((option) => (
          <label key={option} className="relative flex min-h-11 flex-1 items-center justify-center rounded-[5px] text-muted has-checked:bg-brand-soft has-checked:font-semibold has-checked:text-brand-strong has-focus-visible:outline-2 has-focus-visible:outline-brand">
            <input type="radio" name={label} className="sr-only" checked={value === option} onChange={() => onChange(option)} />
            {option}
          </label>
        ))}
      </div>
    </fieldset>
  )
}
