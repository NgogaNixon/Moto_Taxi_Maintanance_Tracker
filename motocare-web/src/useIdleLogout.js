import { useEffect, useRef } from 'react'

export function useIdleLogout(onIdle, minutes = 15) {
  const callback = useRef(onIdle)
  callback.current = onIdle

  useEffect(() => {
    let timer
    const events = ['mousemove', 'keydown', 'click', 'scroll', 'touchstart']

    function reset() {
      clearTimeout(timer)
      timer = setTimeout(() => callback.current(), minutes * 60 * 1000)
    }

    events.forEach((name) => window.addEventListener(name, reset))
    reset()

    return () => {
      clearTimeout(timer)
      events.forEach((name) => window.removeEventListener(name, reset))
    }
  }, [minutes])
}