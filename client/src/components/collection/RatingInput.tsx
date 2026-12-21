import { useState } from 'react'
import { StarIcon } from '../icons'

/** Five stars backed by radio buttons, so they work with a keyboard and a screen reader. */
export function RatingInput({ error }: { error?: string }) {
  const [rating, setRating] = useState(0)
  const [hovered, setHovered] = useState(0)

  return (
    <fieldset>
      <legend className="font-medium">Your rating</legend>
      <div className="mt-1 -ml-1 flex text-(--c-accent)" onMouseLeave={() => setHovered(0)}>
        {[1, 2, 3, 4, 5].map((stars) => (
          <label
            key={stars}
            className="relative grid size-11 place-items-center rounded-md has-focus-visible:outline-2 has-focus-visible:outline-(--c-accent) [&_svg]:size-8"
            onMouseEnter={() => setHovered(stars)}
          >
            <input type="radio" name="rating" value={stars} required className="sr-only" checked={rating === stars} onChange={() => setRating(stars)} />
            <span className="sr-only">{stars === 1 ? '1 star' : `${stars} stars`}</span>
            <StarIcon filled={stars <= (hovered || rating)} />
          </label>
        ))}
      </div>
      {error && <p className="mt-1 text-sm font-semibold">⚠ {error}</p>}
    </fieldset>
  )
}
