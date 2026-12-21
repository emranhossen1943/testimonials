import { useEffect, useState } from 'react'
import { Button } from './ui'

export function CopyButton({ text, label }: { text: string; label: string }) {
  const [state, setState] = useState<'idle' | 'copied' | 'failed'>('idle')
  useEffect(() => {
    if (state === 'idle') return
    const timer = setTimeout(() => setState('idle'), 2500)
    return () => clearTimeout(timer)
  }, [state])

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(text)
      setState('copied')
    } catch {
      setState('failed')
    }
  }
  return (
    <Button onClick={() => void copy()}>
      <span aria-live="polite">{{ idle: label, copied: 'Copied', failed: 'Select the text and copy it' }[state]}</span>
    </Button>
  )
}
