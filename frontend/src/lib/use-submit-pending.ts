import { useCallback, useEffect, useState } from "react"

/**
 * Controla el estado `pending` en formularios POST para prevenir envíos
 * duplicados y habilitar la transición visual de carga en el botón submit.
 */
export function useSubmitPending() {
  const [pending, setPending] = useState(false)

  useEffect(() => {
    const onPageShow = (e: PageTransitionEvent) => {
      if (e.persisted) setPending(false)
    }
    window.addEventListener("pageshow", onPageShow)
    return () => window.removeEventListener("pageshow", onPageShow)
  }, [])

  const handleSubmit = useCallback(
    (e: React.FormEvent<HTMLFormElement>, guard?: () => boolean) => {
      if (pending) {
        e.preventDefault()
        return
      }
      if (guard && !guard()) {
        e.preventDefault()
        return
      }
      if (!e.defaultPrevented) {
        setPending(true)
      }
    },
    [pending]
  )

  const resetPending = useCallback(() => setPending(false), [])

  return { pending, handleSubmit, resetPending }
}
