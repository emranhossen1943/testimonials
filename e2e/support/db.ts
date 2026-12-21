import { execFileSync } from 'node:child_process'
import { databaseName } from '../playwright.config'
import type { Space } from './spaces'

export interface Flags {
  loved?: boolean
  favorite?: boolean
  hidden?: boolean
}

/** Sets what the owner decides in the inbox directly in the test database, by customer name. */
export function curate(space: Space, customers: Record<string, Flags>) {
  const bit = (value = false) => (value ? 1 : 0)
  const sql = Object.entries(customers).map(([name, { loved, favorite, hidden }]) =>
    `UPDATE Testimonials SET IsOnWallOfLove = ${bit(loved)}, IsFavorite = ${bit(favorite)}, IsHidden = ${bit(hidden)}
     WHERE SpaceId = ${space.id} AND CustomerName = N'${name.replaceAll("'", "''")}';
     IF @@ROWCOUNT <> 1 THROW 50000, 'No such testimonial', 1;`,
  )
  execFileSync('sqlcmd', ['-S', '(localdb)\\MSSQLLocalDB', '-E', '-d', databaseName, '-I', '-b', '-Q', sql.join('\n')], { stdio: 'pipe' })
}
