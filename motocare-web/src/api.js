export async function api(url, method = 'GET', body) {
  const response = await fetch(url, {
    method,
    headers: body ? { 'Content-Type': 'application/json' } : {},
    body: body ? JSON.stringify(body) : undefined,
  })

  let data = null
  try {
    data = await response.json()
  } catch {
    data = null
  }

  return { ok: response.ok, status: response.status, data }
}

export function errorText(result) {
  if (result.data && result.data.message) {
    return result.data.message
  }
  if (result.data && result.data.errors) {
    const first = Object.values(result.data.errors)[0]
    return first[0]
  }
  return 'Something went wrong. Please try again.'
}