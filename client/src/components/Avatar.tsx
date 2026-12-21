export function Avatar({ name, photoUrl }: { name: string; photoUrl: string | null }) {
  if (photoUrl) return <img src={photoUrl} alt="" loading="lazy" className="size-11 shrink-0 rounded-full object-cover" />
  return (
    <span aria-hidden="true" className="grid size-11 shrink-0 place-items-center rounded-full bg-brand-soft font-semibold text-brand-strong">
      {[...name][0]?.toUpperCase()}
    </span>
  )
}
