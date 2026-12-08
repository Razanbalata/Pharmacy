import { describe, expect, it } from 'vitest'
import html from '../../index.html?raw'
import manifestText from '../../public/manifest.webmanifest?raw'
import serviceWorker from '../../public/sw.js?raw'

interface Manifest {
  name: string
  lang: string
  dir: string
  start_url: string
  display: string
  icons: { src: string; sizes: string; purpose: string }[]
}

/** Every icon file shipped in public/icons, as the address the browser asks for. */
const iconFiles = Object.keys(import.meta.glob('../../public/icons/*.png')).map((path) =>
  path.replace('../../public', ''),
)

describe('installing as an app', () => {
  const manifest = JSON.parse(manifestText) as Manifest

  it('describes an Arabic app that opens in its own window', () => {
    expect(manifest.name).toBe('فارما سمارت')
    expect(manifest).toMatchObject({
      lang: 'ar',
      dir: 'rtl',
      start_url: '/',
      display: 'standalone',
    })
  })

  it('has the 192 and 512 icons browsers need, plus a maskable one, all shipped', () => {
    const sizes = manifest.icons.map((icon) => icon.sizes)
    expect(sizes).toEqual(expect.arrayContaining(['192x192', '512x512']))
    expect(manifest.icons.some((icon) => icon.purpose === 'maskable')).toBe(true)
    for (const icon of manifest.icons) expect(iconFiles).toContain(icon.src)
  })

  it('is linked from the page, and saved for opening without internet', () => {
    expect(html).toContain('rel="manifest" href="/manifest.webmanifest"')
    expect(iconFiles).toContain('/icons/apple-touch-icon.png')
    expect(serviceWorker).toContain("'/manifest.webmanifest'")
  })
})
