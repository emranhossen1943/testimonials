import { Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts'
import type { ChartPoint, Density } from '../api/dashboard'

/** "2026-12-01" as a local date. `new Date(text)` would read it as UTC and can land on the day before. */
function localDate(start: string) {
  const [year, month, day] = start.split('-').map(Number)
  return new Date(year, month - 1, day)
}

const shortLabel = (start: string, density: Density) =>
  localDate(start).toLocaleDateString(undefined, density === 'Monthly' ? { month: 'short', year: '2-digit' } : { month: 'short', day: 'numeric' })

const longLabel = (start: string, density: Density) =>
  (density === 'Weekly' ? 'Week of ' : '') +
  localDate(start).toLocaleDateString(undefined, density === 'Monthly' ? { month: 'long', year: 'numeric' } : { dateStyle: 'medium' })

export default function CollectionChart({ points, density }: { points: ChartPoint[]; density: Density }) {
  return (
    <>
      <div className="h-64" aria-hidden="true">
        <ResponsiveContainer width="100%" height="100%">
          <BarChart data={points} margin={{ top: 8, right: 4, bottom: 0, left: -20 }}>
            <CartesianGrid vertical={false} stroke="var(--color-line)" />
            <XAxis dataKey="start" tickFormatter={(start: string) => shortLabel(start, density)} tickLine={false} axisLine={{ stroke: 'var(--color-line)' }} tick={{ fill: 'var(--color-muted)', fontSize: 13 }} minTickGap={24} />
            <YAxis allowDecimals={false} tickLine={false} axisLine={false} tick={{ fill: 'var(--color-muted)', fontSize: 13 }} />
            <Tooltip
              cursor={{ fill: 'var(--color-brand-soft)' }}
              content={({ active, payload }) => {
                const point = payload?.[0]?.payload as ChartPoint | undefined
                if (!active || !point) return null
                return (
                  <div className="rounded-md border border-line bg-surface px-3 py-2 text-sm shadow-lg">
                    <p className="text-muted">{longLabel(point.start, density)}</p>
                    <p className="font-semibold">{point.count === 1 ? '1 testimonial' : `${point.count} testimonials`}</p>
                  </div>
                )
              }}
            />
            <Bar dataKey="count" fill="var(--color-brand)" radius={[3, 3, 0, 0]} maxBarSize={40} isAnimationActive={false} />
          </BarChart>
        </ResponsiveContainer>
      </div>
      <details className="mt-4 text-sm">
        <summary className="py-2 font-medium text-brand">Show as a table</summary>
        <div className="max-h-64 overflow-y-auto">
          <table className="w-full text-left">
            <thead className="sticky top-0 bg-surface">
              <tr><th className="py-1 font-medium">Period</th><th className="py-1 text-right font-medium">Testimonials</th></tr>
            </thead>
            <tbody>
              {points.map((point) => (
                <tr key={point.start} className="border-t border-line">
                  <td className="py-1">{longLabel(point.start, density)}</td>
                  <td className="py-1 text-right tabular-nums">{point.count}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </details>
    </>
  )
}
