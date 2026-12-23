import { execFileSync } from 'node:child_process'
import { darkColors, lightColors, radius, textScale } from './tokens.generated'

describe('tokens', () => {
  it('are current with the installed @sarvika/drawingbook', () => {
    expect(() => execFileSync('node', ['scripts/sync-tokens.mjs', '--check'], { stdio: 'pipe' })).not.toThrow()
  })

  it('have the same color names in light and dark', () => {
    expect(Object.keys(darkColors).sort()).toEqual(Object.keys(lightColors).sort())
  })

  it('carry the web scale and colors', () => {
    expect(textScale.base).toEqual({ fontSize: 14, lineHeight: 20 })
    expect(radius.float).toBe(16)
    expect(lightColors.accent).toBe('#6040E0')
    expect(darkColors.accent).toBe('#A594FE')
    expect(lightColors.hairline).toBe('rgba(0, 0, 0, 0.05)')
  })
})
