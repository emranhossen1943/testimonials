import { Link } from 'react-router'
import { buttonClass } from './styles'

export function UpgradePrompt({ children }: { children: string }) {
  return (
    <div role="alert" className="flex flex-wrap items-center justify-between gap-4 rounded-lg bg-brand-soft p-5 text-brand-strong">
      <p className="font-medium">{children}</p>
      <Link to="/billing" className={buttonClass()}>See Pro</Link>
    </div>
  )
}
