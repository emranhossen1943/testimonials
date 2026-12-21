import { useMutation } from '@tanstack/react-query'
import { useState } from 'react'
import { api, fieldErrors } from '../../api/client'
import type { Testimonial, TestimonialInput } from '../../api/inbox'
import { Button, Checkbox, Dialog, FormError, TextArea, TextField } from '../../components/ui'

interface Props {
  url: string
  testimonial: Testimonial
  onSaved: () => Promise<void>
  onClose: () => void
}

export function EditTestimonialDialog({ url, testimonial, onSaved, onClose }: Props) {
  const { text, rating, customerName, jobTitle, company, socialUrl } = testimonial
  const [input, setInput] = useState<TestimonialInput>({ text, rating, customerName, jobTitle, company, socialUrl })
  const [removePhoto, setRemovePhoto] = useState(false)
  const set = (changes: Partial<TestimonialInput>) => setInput((current) => ({ ...current, ...changes }))
  const save = useMutation({
    mutationFn: async () => {
      await api(url, 'PUT', input)
      if (removePhoto) await api(`${url}/photo`, 'DELETE')
    },
    onSuccess: async () => {
      await onSaved()
      onClose()
    },
  })
  const errors = fieldErrors(save.error)

  return (
    <Dialog title="Edit testimonial" onClose={onClose}>
      <form
        className="space-y-4"
        onSubmit={(event) => {
          event.preventDefault()
          save.mutate()
        }}
      >
        <TextArea label="Text" rows={5} maxLength={2000} value={input.text} onChange={(event) => set({ text: event.target.value })} error={errors.text} />
        {rating !== null && (
          <label className="block font-medium">
            Rating
            <select className="mt-1 block min-h-11 w-full rounded-md border border-line bg-surface px-3" value={input.rating ?? undefined} onChange={(event) => set({ rating: Number(event.target.value) })}>
              {[5, 4, 3, 2, 1].map((stars) => <option key={stars} value={stars}>{stars === 1 ? '1 star' : `${stars} stars`}</option>)}
            </select>
          </label>
        )}
        <TextField label="Name" maxLength={100} value={input.customerName} onChange={(event) => set({ customerName: event.target.value })} error={errors.customername} />
        <TextField label="Job title" required={false} maxLength={100} value={input.jobTitle ?? ''} onChange={(event) => set({ jobTitle: event.target.value })} error={errors.jobtitle} />
        <TextField label="Company" required={false} maxLength={100} value={input.company ?? ''} onChange={(event) => set({ company: event.target.value })} error={errors.company} />
        <TextField label="Social link" required={false} type="url" maxLength={300} value={input.socialUrl ?? ''} onChange={(event) => set({ socialUrl: event.target.value })} error={errors.socialurl} />
        {testimonial.photoUrl && <Checkbox label="Remove the photo" checked={removePhoto} onChange={(event) => setRemovePhoto(event.target.checked)} />}
        <FormError error={save.error} fields={['text', 'customername', 'jobtitle', 'company', 'socialurl']} />
        <div className="flex justify-end gap-3">
          <Button look="secondary" onClick={onClose}>Cancel</Button>
          <Button type="submit" busy={save.isPending}>Save</Button>
        </div>
      </form>
    </Dialog>
  )
}
