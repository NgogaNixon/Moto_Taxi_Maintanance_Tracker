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

const saved = {}

export async function cachedGet(url, seconds = 60) {
  const hit = saved[url]
  if (hit && Date.now() - hit.time < seconds * 1000) {
    return hit.result
  }

  const result = await api(url)
  if (result.ok) {
    saved[url] = { time: Date.now(), result }
  }
  return result
}

export function clearCache(url) {
  if (url) {
    delete saved[url]
  } else {
    Object.keys(saved).forEach((key) => delete saved[key])
  }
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