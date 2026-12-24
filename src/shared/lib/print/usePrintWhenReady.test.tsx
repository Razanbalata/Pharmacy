import { renderHook } from '@testing-library/react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { usePrintWhenReady } from './usePrintWhenReady'

const nextFrames = () => new Promise((resolve) => setTimeout(resolve, 50))

describe('usePrintWhenReady', () => {
  afterEach(() => vi.restoreAllMocks())

  it('waits until what is printed is ready, then prints once for that key', async () => {
    const print = vi.spyOn(window, 'print').mockImplementation(() => {})
    const { rerender } = renderHook(({ key, ready }) => usePrintWhenReady(key, ready), {
      initialProps: { key: 'INV-1' as string | null, ready: false },
    })
    await nextFrames()
    expect(print).not.toHaveBeenCalled()

    rerender({ key: 'INV-1', ready: true })
    await nextFrames()
    expect(print).toHaveBeenCalledOnce()

    rerender({ key: 'INV-1', ready: true })
    await nextFrames()
    expect(print).toHaveBeenCalledOnce()

    rerender({ key: 'INV-2', ready: true })
    await nextFrames()
    expect(print).toHaveBeenCalledTimes(2)
  })

  it('does nothing without a key', async () => {
    const print = vi.spyOn(window, 'print').mockImplementation(() => {})
    renderHook(() => usePrintWhenReady(null, true))
    await nextFrames()
    expect(print).not.toHaveBeenCalled()
  })
})
