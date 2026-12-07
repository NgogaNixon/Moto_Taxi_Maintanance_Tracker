export function statusClass(status) {
  return `request-status is-${(status || '').toLowerCase().replace(' ', '-')}`
}
