import { describe, expect, it } from 'vitest'
import css from './tokens.css?raw'

const vars = new Map<string, string>()
for (const [, name, value] of css.matchAll(/--color-([\w-]+):\s*([^;]+);/g)) {
  vars.set(name, value.trim())
}

function resolve(name: string): string {
  const value = vars.get(name)
  if (!value) throw new Error(`Unknown token --color-${name}`)
  const ref = /^var\(--color-([\w-]+)\)$/.exec(value)
  return ref ? resolve(ref[1]) : value
}

function luminance(hex: string): number {
  const channels = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255)
  const [r, g, b] = channels.map((c) => (c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4))
  return 0.2126 * r + 0.7152 * g + 0.0722 * b
}

function contrast(a: string, b: string): number {
  const [hi, lo] = [luminance(resolve(a)), luminance(resolve(b))].sort((x, y) => y - x)
  return (hi + 0.05) / (lo + 0.05)
}

const backgrounds = ['bg', 'surface', 'surface-alt', 'surface-neutral', 'border']
const textTokens = ['text', 'text-muted']

describe('colour tokens', () => {
  it.each(textTokens.flatMap((fg) => backgrounds.map((bg) => [fg, bg])))(
    '%s on %s meets WCAG AA (4.5:1)',
    (fg, bg) => {
      expect(contrast(fg, bg)).toBeGreaterThanOrEqual(4.5)
    },
  )

  it.each([
    ['on-accent', 'accent'],
    ['on-accent-alt', 'accent-alt'],
  ])('%s on %s meets WCAG AA (4.5:1)', (fg, bg) => {
    expect(contrast(fg, bg)).toBeGreaterThanOrEqual(4.5)
  })

  it('main text meets WCAG AAA (7:1) on the page background', () => {
    expect(contrast('text', 'bg')).toBeGreaterThanOrEqual(7)
  })
})
