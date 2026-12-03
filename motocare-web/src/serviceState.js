export function serviceState(kmSince, interval = 3000) {
  const remaining = interval - kmSince
  const left = Math.max(0, remaining / interval)

  if (remaining <= 0) {
    return {
      state: 'late',
      word: 'Overdue',
      detail: Math.abs(remaining).toLocaleString() + ' km past service',
      left: 0,
    }
  }

  if (left <= 0.3) {
    return {
      state: 'soon',
      word: 'Due soon',
      detail: remaining.toLocaleString() + ' km to next service',
      left,
    }
  }

  return {
    state: 'ok',
    word: 'Healthy',
    detail: remaining.toLocaleString() + ' km to next service',
    left,
  }
}