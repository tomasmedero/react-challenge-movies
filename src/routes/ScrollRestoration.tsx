import { useLayoutEffect } from 'react'
import { useLocation, useNavigationType } from 'react-router-dom'

const positions = new Map<string, number>()

export function ScrollRestoration() {
  const { key } = useLocation()
  const navigation = useNavigationType()

  useLayoutEffect(() => {
    const previous = navigation === 'POP' ? positions.get(key) || 0 : 0
    let restoring = previous > 0
    const observer = new ResizeObserver(restore)
    const timeout = window.setTimeout(stop, 5000)

    function stop() {
      restoring = false
      observer.disconnect()
      window.clearTimeout(timeout)
    }

    function restore() {
      window.scrollTo({ top: previous, behavior: 'instant' })
      if (Math.abs(window.scrollY - previous) < 2) stop()
    }

    restore()
    if (restoring) observer.observe(document.body)

    const remember = () => {
      if (restoring) return
      positions.set(key, window.scrollY)
      if (positions.size > 100) {
        const oldest = positions.keys().next().value
        if (oldest !== undefined) positions.delete(oldest)
      }
    }
    window.addEventListener('scroll', remember, { passive: true })
    window.addEventListener('wheel', stop, { passive: true })
    window.addEventListener('touchstart', stop, { passive: true })
    window.addEventListener('keydown', stop)
    return () => {
      stop()
      window.removeEventListener('scroll', remember)
      window.removeEventListener('wheel', stop)
      window.removeEventListener('touchstart', stop)
      window.removeEventListener('keydown', stop)
    }
  }, [key, navigation])

  useLayoutEffect(() => {
    const previous = window.history.scrollRestoration
    window.history.scrollRestoration = 'manual'
    return () => { window.history.scrollRestoration = previous }
  }, [])

  return null
}
