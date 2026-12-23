/**
 * A token color with an opacity: `alpha('#6040E0', 0.15)`. Takes #RGB, #RRGGBB and rgb()/rgba() colors.
 */
export function alpha(color: string, opacity: number): string {
  const hex = /^#([\da-f]{3}|[\da-f]{6})$/i.exec(color)
  if (hex) {
    const h = hex[1]!.length === 3 ? [...hex[1]!].map((c) => c + c).join('') : hex[1]!
    const [r, g, b] = [0, 2, 4].map((i) => parseInt(h.slice(i, i + 2), 16))
    return `rgba(${r}, ${g}, ${b}, ${opacity})`
  }
  const rgb = /^rgba?\(([^)]+)\)$/.exec(color)
  if (rgb) {
    const [r, g, b, a = '1'] = rgb[1]!.split(',').map((p) => p.trim())
    return `rgba(${r}, ${g}, ${b}, ${Number(a) * opacity})`
  }
  return color
}

/** A style object that can be filled in step by step. */
export type Writable<T> = { -readonly [K in keyof T]: T[K] }

/** Space in steps of 4px, as on the web Stack: `space(5)` is 20. */
export const space = (step: number): number => step * 4
