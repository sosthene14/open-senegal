const API_URL = (
  import.meta.env.VITE_API_URL ?? 'http://localhost:8000/api/v1'
).replace(/\/$/, '')

export async function requestJson<T>(
  path: string,
  init?: RequestInit,
): Promise<T> {
  const response = await fetch(`${API_URL}${path}`, init)
  if (!response.ok) {
    let message = `Erreur ${response.status}`
    try {
      const body = (await response.json()) as {
        detail?: string | { message?: string }
      }
      if (typeof body.detail === 'string') message = body.detail
      if (typeof body.detail === 'object' && body.detail?.message) {
        message = body.detail.message
      }
    } catch {
      message = `Erreur ${response.status}`
    }
    throw new Error(message)
  }
  if (response.status === 204) return undefined as T
  return (await response.json()) as T
}
