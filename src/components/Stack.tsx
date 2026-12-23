import { View, type ViewProps, type ViewStyle } from 'react-native'
import { space, type Writable } from '../theme/color'

export interface StackProps extends ViewProps {
  /** `column` (default) or `row`. */
  direction?: 'row' | 'column'
  /** Space between the children, in steps of 4px. */
  gap?: number
  align?: ViewStyle['alignItems']
  justify?: ViewStyle['justifyContent']
  wrap?: boolean
  /** Space around the children, in steps of 4px. */
  padding?: number
  paddingX?: number
  paddingY?: number
  /** Takes the free space of the row or column around it. */
  grow?: boolean
}

/** Lays out its children in a row or a column with a gap from the 4px scale. */
export function Stack({ direction = 'column', gap = 0, align, justify, wrap, padding, paddingX, paddingY, grow, style, ...rest }: StackProps) {
  const s: Writable<ViewStyle> = { flexDirection: direction, gap: space(gap) }
  if (align) s.alignItems = align
  if (justify) s.justifyContent = justify
  if (wrap) s.flexWrap = 'wrap'
  if (padding !== undefined) s.padding = space(padding)
  if (paddingX !== undefined) s.paddingHorizontal = space(paddingX)
  if (paddingY !== undefined) s.paddingVertical = space(paddingY)
  if (grow) s.flex = 1
  return <View {...rest} style={[s, style]} />
}
