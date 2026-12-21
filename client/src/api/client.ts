/** The problem details format every API error uses. */
interface Problem {
  title?: string
  detail?: string
  status?: number
  code?: string
  errors?: Record<string, string[]>
}

export class ApiError extends Error {
  readonly status: number
  /** Machine-readable reason, for example `space_limit_reached`. */
  readonly code?: string
  /** Validation messages by lower-cased field name. */
  readonly fields: Record<string, string>

  constructor(status: number, problem: Problem) {
    const fields = Object.fromEntries(
      Object.entries(problem.errors ?? {}).map(([name, messages]) => [name.toLowerCase(), messages[0]]),
    )
    super(problem.detail ?? Object.values(fields)[0] ?? problem.title ?? 'Something went wrong. Please try again.')
    this.name = 'ApiError'
    this.status = status
    this.code = problem.code
    this.fields = fields
  }
}

const unreachable = "We can't reach the server right now. Check your connection and try again."

type Method = 'GET' | 'POST' | 'PUT' | 'PATCH' | 'DELETE'

/** Calls the API and returns its JSON. FormData bodies are sent as they are; anything else is sent as JSON. */
export async function api<T = void>(path: string, method: Method = 'GET', body?: unknown): Promise<T> {
  const headers: Record<string, string> = { Accept: 'application/json' }
  const isForm = body instanceof FormData
  if (body !== undefined && !isForm) headers['Content-Type'] = 'application/json'

  let response: Response
  try {
    response = await fetch(path, {
      method,
      headers,
      credentials: 'same-origin',
      body: isForm ? body : body === undefined ? undefined : JSON.stringify(body),
    })
  } catch {
    throw new ApiError(0, { title: unreachable })
  }

  const text = await response.text()
  const data: unknown = text && response.headers.get('Content-Type')?.includes('json') ? JSON.parse(text) : undefined

  if (!response.ok) throw new ApiError(response.status, (data as Problem | undefined) ?? (response.status >= 502 ? { title: unreachable } : {}))
  return data as T
}

/** Validation messages by field, for a failed request that has them. */
export const fieldErrors = (error: unknown) => (error instanceof ApiError ? error.fields : {})
