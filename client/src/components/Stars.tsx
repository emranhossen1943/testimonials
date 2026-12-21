import { StarIcon } from './icons'

export function Stars({ rating }: { rating: number }) {
  return (
    <span role="img" aria-label={`${rating} out of 5 stars`} className="inline-flex text-star">
      {[1, 2, 3, 4, 5].map((star) => <StarIcon key={star} filled={star <= rating} />)}
    </span>
  )
}
