export const SIZES = [14, 16, 18, 20, 22]

function read(key, fallback) {
  try {
    return localStorage.getItem(key) || fallback
  } catch {
    return fallback
  }
}

function save(key, value) {
  try {
    localStorage.setItem(key, value)
  } catch {
    return
  }
}

export function getTheme() {
  return read('theme', 'light')
}

export function setTheme(theme) {
  save('theme', theme)
  document.documentElement.setAttribute('data-theme', theme)
}

export function getSizeIndex() {
  const index = Number(read('sizeIndex', '1'))
  return index >= 0 && index < SIZES.length ? index : 1
}

export function setSizeIndex(index) {
  save('sizeIndex', String(index))
  document.documentElement.style.setProperty('--font-size', SIZES[index] + 'px')
}

export function applyPreferences() {
  setTheme(getTheme())
  setSizeIndex(getSizeIndex())
}