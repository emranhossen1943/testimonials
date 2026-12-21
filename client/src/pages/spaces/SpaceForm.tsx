import { useState } from 'react'
import { fieldErrors } from '../../api/client'
import { themes, type FieldSetting, type SpaceInput } from '../../api/spaces'
import { CollectionForm } from '../../components/collection/CollectionForm'
import { themeStyle, themeSwatch } from '../../components/collection/themes'
import { Button, Card, Checkbox, FormError, TextArea, TextField } from '../../components/ui'

const optionalFields = [
  { key: 'jobTitleField', label: 'Job title' },
  { key: 'companyField', label: 'Company' },
  { key: 'socialLinkField', label: 'Social link' },
  { key: 'photoField', label: 'Profile photo' },
] as const

interface Props {
  initial: SpaceInput
  submitLabel: string
  busy: boolean
  error: unknown
  onSubmit: (space: SpaceInput) => void
}

export function SpaceForm({ initial, submitLabel, busy, error, onSubmit }: Props) {
  const [space, setSpace] = useState(initial)
  const set = (changes: Partial<SpaceInput>) => setSpace((current) => ({ ...current, ...changes }))
  const errors = fieldErrors(error)

  return (
    <div className="grid items-start gap-8 lg:grid-cols-2">
      <form
        className="min-w-0 space-y-6"
        onSubmit={(event) => {
          event.preventDefault()
          onSubmit(space)
        }}
      >
        <Card title="What customers read">
          <div className="space-y-4">
            <TextField label="Title" maxLength={100} placeholder="Wedding Cakes" value={space.title} onChange={(event) => set({ title: event.target.value })} error={errors.title} />
            <TextField label="Subtitle" required={false} maxLength={200} placeholder="Sweet Crumbs Bakery" value={space.subtitle ?? ''} onChange={(event) => set({ subtitle: event.target.value })} error={errors.subtitle} />
            <TextArea label="Your ask" maxLength={500} rows={3} hint="The question your customers answer." value={space.ask} onChange={(event) => set({ ask: event.target.value })} error={errors.ask} />
            {space.slug !== undefined && (
              <>
                <TextField label="Public link" maxLength={60} hint={`${window.location.origin}/s/${space.slug}`} value={space.slug} onChange={(event) => set({ slug: event.target.value.toLowerCase() })} error={errors.slug} />
                {space.slug !== initial.slug && (
                  <p role="alert" className="rounded-md bg-notice-soft px-4 py-3 text-notice">
                    The old link will stop working. Replace it everywhere you've shared or printed it.
                  </p>
                )}
              </>
            )}
          </div>
        </Card>

        <Card title="What customers fill in">
          <ul className="divide-y divide-line">
            {['Name', 'Email'].map((name) => (
              <li key={name} className="flex min-h-12 items-center justify-between">
                <span>{name}</span>
                <span className="text-muted">Always required</span>
              </li>
            ))}
            {optionalFields.map(({ key, label }) => {
              const setting: FieldSetting = space[key]
              return (
                <li key={key} className="flex flex-wrap items-center justify-between gap-x-6">
                  <Checkbox label={label} checked={setting !== 'Off'} onChange={(event) => set({ [key]: event.target.checked ? 'Optional' : 'Off' })} />
                  {setting !== 'Off' && (
                    <Checkbox label="Required" aria-label={`${label} is required`} checked={setting === 'Required'} onChange={(event) => set({ [key]: event.target.checked ? 'Required' : 'Optional' })} />
                  )}
                </li>
              )
            })}
            <li>
              <Checkbox label="Star rating" checked={space.collectRating} onChange={(event) => set({ collectRating: event.target.checked })} />
            </li>
          </ul>
        </Card>

        <Card title="Theme">
          <div role="radiogroup" aria-label="Theme" className="grid grid-cols-2 gap-3">
            {themes.map((theme) => {
              const swatch = themeSwatch(theme)
              return (
                <label key={theme} className="relative flex min-h-14 items-center gap-3 rounded-md border border-line px-3 has-checked:border-brand has-checked:bg-brand-soft has-focus-visible:outline-2 has-focus-visible:outline-brand">
                  <input type="radio" name="theme" className="sr-only" checked={space.theme === theme} onChange={() => set({ theme })} />
                  <span className="flex overflow-hidden rounded-full border border-line" aria-hidden="true">
                    {[swatch.page, swatch.card, swatch.accent].map((color) => <span key={color} className="h-6 w-3" style={{ background: color }} />)}
                  </span>
                  {theme}
                </label>
              )
            })}
          </div>
        </Card>

        <FormError error={error} fields={['title', 'subtitle', 'ask', 'slug']} />
        <Button type="submit" busy={busy}>{submitLabel}</Button>
      </form>

      <section aria-label="Preview" className="min-w-0 lg:sticky lg:top-8">
        <h2 className="mb-3 font-semibold">Preview</h2>
        <div className="max-h-[80vh] overflow-y-auto rounded-xl bg-(--c-page) p-4" style={themeStyle(space.theme)}>
          <CollectionForm space={space} preview />
        </div>
      </section>
    </div>
  )
}
