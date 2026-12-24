import { useEffect, useRef } from 'react'

/**
 * Opens the print window once for each `key`, after the page has drawn what is to be printed.
 * Printing in the same step as saving caught the page before the receipt existed: an empty sheet.
 */
export function usePrintWhenReady(key: string | null, ready: boolean): void {
  const printedFor = useRef<string | null>(null)

  useEffect(() => {
    if (key === null || !ready || printedFor.current === key) return
    // Two frames: the first lets React's change reach the screen, the second runs after it is painted.
    let frame = requestAnimationFrame(() => {
      frame = requestAnimationFrame(() => {
        printedFor.current = key
        window.print()
      })
    })
    return () => cancelAnimationFrame(frame)
  }, [key, ready])
}
