import { useEffect, useLayoutEffect, useRef, useState } from 'react'
import { api } from '../api/client'
import type { PublicWidget } from '../api/widgets'
import { EmbedView } from '../components/embed/EmbedView'

/** The page inside the frame on other people's websites. If there is nothing to show, it stays empty. */
export function EmbedPage({ id }: { id: string }) {
  const [widget, setWidget] = useState<PublicWidget>()
  const content = useRef<HTMLDivElement>(null)

  useEffect(() => {
    // Visitors can't act on an error, so they see nothing instead.
    api<PublicWidget>(`/api/public/widgets/${id}`).then(setWidget, () => undefined)
  }, [id])

  // Fills the rest of a plain iframe that is higher than the testimonials.
  const background = widget?.testimonials.length ? widget.backgroundColor : 'transparent'
  useLayoutEffect(() => {
    document.body.style.background = background
  }, [background])

  // Tells embed.js on the host page how high the frame must be.
  useLayoutEffect(() => {
    const element = content.current
    if (!element || !widget) return
    const report = () => window.parent.postMessage({ type: 'testimonials:height', height: Math.ceil(element.getBoundingClientRect().height) }, '*')
    report() // Browsers may hold back the observer while the frame is off screen.
    const observer = new ResizeObserver(report)
    observer.observe(element)
    return () => observer.disconnect()
  }, [widget])

  return <div ref={content}>{widget && <EmbedView settings={widget} testimonials={widget.testimonials} />}</div>
}
