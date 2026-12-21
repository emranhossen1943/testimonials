import { useEffect, useRef, useState, type CSSProperties, type ReactElement, type RefObject } from 'react'
import type { EmbedTestimonial, WidgetSettings } from '../../api/widgets'
import { ChevronIcon, StarIcon } from '../icons'

const light = { '--w-card': '#ffffff', '--w-text': '#17211e', '--w-muted': '#586661', '--w-line': '#d5dcd9', '--w-star': '#c77700', colorScheme: 'light' }
const dark = { '--w-card': '#1c2523', '--w-text': '#f2f6f4', '--w-muted': '#aab8b3', '--w-line': '#3a4744', '--w-star': '#f7b733', colorScheme: 'dark' }

const entrances = {
  None: '',
  Fade: 'motion-safe:animate-embed-fade',
  Slide: 'motion-safe:animate-embed-slide',
}

interface Props {
  settings: WidgetSettings
  testimonials: EmbedTestimonial[]
}

/**
 * What visitors of the owner's website see. The builder's preview shows the same component.
 * Text is only ever on the cards, so it stays readable on any background colour.
 */
export function EmbedView({ settings, testimonials }: Props) {
  const root = useRef<HTMLDivElement>(null)
  const seen = useSeen(root)
  if (testimonials.length === 0) return null

  const { layout, animation, showRating } = settings
  const cards = testimonials.map((testimonial, index) => (
    <TestimonialCard
      // The list never changes while it is shown, and visitors get no ids.
      key={index}
      testimonial={testimonial}
      showRating={showRating}
      className={entrances[animation]}
      style={{ animationDelay: `${Math.min(index, 8) * 80}ms`, animationPlayState: seen ? 'running' : 'paused' }}
    />
  ))

  return (
    <div ref={root} className="p-4 text-(--w-text)" style={{ ...(settings.darkMode ? dark : light), background: settings.backgroundColor } as CSSProperties}>
      {/* The key plays the entrance again when the owner picks another one in the builder. */}
      {layout === 'Carousel' ? <Carousel key={animation} cards={cards} /> : <Masonry key={animation} cards={cards} />}
    </div>
  )
}

function Masonry({ cards }: { cards: ReactElement[] }) {
  // As many columns as fit, but never more than there are cards. The gap below a card is padding,
  // because browsers drop a margin at the end of a column.
  const columns = Math.min(cards.length, 4)
  return (
    <ul className="mx-auto -mb-4 gap-4" style={{ columns: `16rem ${columns}`, maxWidth: `${columns * 28}rem` }}>
      {cards.map((card) => <li key={card.key} className="break-inside-avoid pb-4">{card}</li>)}
    </ul>
  )
}

function Carousel({ cards }: { cards: ReactElement[] }) {
  const track = useRef<HTMLUListElement>(null)
  const [edges, setEdges] = useState({ start: true, end: true })

  useEffect(() => {
    const list = track.current!
    const update = () => setEdges({ start: list.scrollLeft <= 1, end: list.scrollLeft + list.clientWidth >= list.scrollWidth - 1 })
    const observer = new ResizeObserver(update)
    observer.observe(list)
    list.addEventListener('scroll', update, { passive: true })
    return () => {
      observer.disconnect()
      list.removeEventListener('scroll', update)
    }
  }, [])

  const step = (direction: 1 | -1) => {
    const list = track.current!
    const slides = [...list.children] as HTMLElement[]
    const width = slides.length > 1 ? slides[1].offsetLeft - slides[0].offsetLeft : list.clientWidth
    const calm = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    list.scrollTo({ left: (Math.round(list.scrollLeft / width) + direction) * width, behavior: calm ? 'instant' : 'smooth' })
  }

  return (
    <section
      aria-label="Testimonials"
      aria-roledescription="carousel"
      onKeyDown={(event) => {
        if (event.key !== 'ArrowLeft' && event.key !== 'ArrowRight') return
        event.preventDefault()
        step(event.key === 'ArrowRight' ? 1 : -1)
      }}
    >
      <ul
        ref={track}
        tabIndex={0}
        aria-label="Testimonials, use the arrow keys to browse"
        className="relative flex snap-x snap-mandatory justify-center-safe gap-4 overflow-x-auto rounded-xl [scrollbar-width:none] focus-visible:outline-(--w-text)"
      >
        {cards.map((card) => <li key={card.key} className="flex w-[min(22rem,100%)] shrink-0 snap-start">{card}</li>)}
      </ul>
      {!(edges.start && edges.end) && (
        <div className="mt-4 flex justify-center gap-3">
          <StepButton label="Previous testimonial" disabled={edges.start} onClick={() => step(-1)} />
          <StepButton label="Next testimonial" next disabled={edges.end} onClick={() => step(1)} />
        </div>
      )}
    </section>
  )
}

function StepButton({ label, next = false, disabled, onClick }: { label: string; next?: boolean; disabled: boolean; onClick: () => void }) {
  return (
    <button
      type="button"
      aria-label={label}
      // Not `disabled`, which would drop the keyboard focus at the last card.
      aria-disabled={disabled}
      onClick={onClick}
      className="grid size-11 place-items-center rounded-full border border-(--w-line) bg-(--w-card) hover:border-(--w-text) focus-visible:outline-(--w-text) aria-disabled:cursor-default aria-disabled:border-(--w-line) aria-disabled:text-(--w-line)"
    >
      <ChevronIcon left={!next} />
    </button>
  )
}

interface CardProps {
  testimonial: EmbedTestimonial
  showRating: boolean
  className: string
  style: CSSProperties
}

function TestimonialCard({ testimonial, showRating, className, style }: CardProps) {
  const { text, rating, customerName, jobTitle, company, socialUrl, photoUrl } = testimonial
  const role = [jobTitle, company].filter(Boolean).join(', ')
  return (
    <figure className={`flex w-full min-w-0 flex-col rounded-xl border border-(--w-line) bg-(--w-card) p-5 wrap-anywhere ${className}`} style={style}>
      {showRating && rating !== null && (
        <div role="img" aria-label={`${rating} out of 5 stars`} className="mb-3 flex text-(--w-star)">
          {[1, 2, 3, 4, 5].map((star) => <StarIcon key={star} filled={star <= rating} />)}
        </div>
      )}
      <blockquote className="whitespace-pre-line">{text}</blockquote>
      <figcaption className="mt-auto flex items-center gap-3 pt-4">
        {photoUrl ? (
          <img src={photoUrl} alt="" width="44" height="44" loading="lazy" className="size-11 shrink-0 rounded-full object-cover" />
        ) : (
          <span aria-hidden="true" className="grid size-11 shrink-0 place-items-center rounded-full border border-(--w-line) font-semibold text-(--w-muted)">
            {[...customerName][0]?.toUpperCase()}
          </span>
        )}
        <span className="min-w-0">
          {socialUrl ? (
            <a href={socialUrl} target="_blank" rel="noreferrer nofollow" className="font-semibold underline underline-offset-2 focus-visible:outline-(--w-text)">{customerName}</a>
          ) : (
            <span className="font-semibold">{customerName}</span>
          )}
          {role && <span className="block text-sm text-(--w-muted)">{role}</span>}
        </span>
      </figcaption>
    </figure>
  )
}

/** True once the element has been on screen. Most embeds sit below the fold, where nobody would see the entrance. */
function useSeen(ref: RefObject<Element | null>) {
  const [seen, setSeen] = useState(false)
  useEffect(() => {
    if (!ref.current) return
    const observer = new IntersectionObserver(([entry]) => {
      if (!entry.isIntersecting) return
      setSeen(true)
      observer.disconnect()
    })
    observer.observe(ref.current)
    return () => observer.disconnect()
  }, [ref])
  return seen
}
