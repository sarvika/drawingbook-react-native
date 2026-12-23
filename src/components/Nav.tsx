import { Children, createContext, isValidElement, useContext, useEffect, useRef, useState, type ComponentType, type ReactNode } from 'react'
import { Animated, Easing, Platform, Pressable, View, type ColorValue } from 'react-native'
import { useReducedMotion } from '../theme/motion'
import { useTheme } from '../theme/ThemeProvider'
import { radius } from '../theme/tokens.generated'
import { Text } from './Text'

/** An icon component such as one from lucide-react-native: drawn at `size` in `color`. */
export type NavIcon = ComponentType<{ size?: number | string; color?: ColorValue | null }>

/**
 * How tall the rows are. `comfortable`: 44px rows, the touch target a finger needs (the default on iOS and Android).
 * `compact`: 32px top rows and 28px nested rows for a mouse (the default on the web).
 */
export type NavDensity = 'comfortable' | 'compact'

const METRICS = {
  comfortable: { top: 44, nested: 44, tile: 30, gap: 2, sectionGap: 12 },
  compact: { top: 32, nested: 28, tile: 24, gap: 1, sectionGap: 10 },
} as const

/** Space inside a top-level row before its icon tile, and between the guide rail and the rows on it. */
const PAD = 8
const RAIL_PAD = 8
/** Nested rows indent their words by this much, and their own children's rail sits under the words. */
const NESTED_PAD = 12

/**
 * How the open page is marked. `edge`: its words turn to the accent and a short accent line sits at the right edge of the
 * list, as on a docs site. `fill`: the row gets the soft accent fill and a mark on the guide rail.
 */
export type NavIndicator = 'edge' | 'fill'

interface NavContext {
  density: NavDensity
  depth: number
  indicator: NavIndicator
  edgeInset: number
}

const Context = createContext<NavContext>({ density: Platform.OS === 'web' ? 'compact' : 'comfortable', depth: 0, indicator: 'edge', edgeInset: 0 })

export interface NavListProps {
  /** Row height: `comfortable` (44px, for touch) or `compact` (for a mouse). Default: comfortable on phones, compact on the web. */
  density?: NavDensity
  /** What the list is, read out by screen readers. Default "Navigation". */
  label?: string
  /** How the open page is marked: `edge` (default) or `fill`. See NavIndicator. */
  indicator?: NavIndicator
  /**
   * With `edge`: how far the edge of the sidebar is past the right end of the rows, such as the ScrollView's padding,
   * so the line sits on the sidebar's edge. Default 0, at the end of the rows.
   */
  edgeInset?: number
  children: ReactNode
}

/**
 * A navigation list: top-level items and sections, each section with its pages on a guide rail. Put it in a ScrollView,
 * a sidebar or a drawer. Opening a page inside a folded section or item unfolds it.
 */
export function NavList({ density, label = 'Navigation', indicator = 'edge', edgeInset = 0, children }: NavListProps) {
  const fallback = useContext(Context).density
  const d = density ?? fallback
  return (
    <Context.Provider value={{ density: d, depth: 0, indicator, edgeInset }}>
      <View accessibilityRole="list" accessibilityLabel={label} style={{ gap: METRICS[d].sectionGap }}>
        {children}
      </View>
    </Context.Provider>
  )
}

interface FoldProps {
  /** Unfolded, when you control it. Leave it out and the component keeps its own state. */
  open?: boolean
  /** Unfolded at first, when the component keeps its own state. */
  defaultOpen?: boolean
  onOpenChange?: (open: boolean) => void
}

export interface NavSectionProps extends FoldProps {
  title: string
  icon?: NavIcon
  children: ReactNode
}

/**
 * A group of pages under a title that folds. Its icon tile turns to the accent while one of its pages is open. Unfolded
 * by default.
 */
export function NavSection({ title, icon, open, defaultOpen = true, onOpenChange, children }: NavSectionProps) {
  const lit = containsActive(children)
  const [isOpen, setOpen] = useFold(open, defaultOpen, onOpenChange, lit)
  return (
    <View>
      <TopRow label={title} icon={icon} highlighted={lit} expanded={isOpen} onPress={() => setOpen(!isOpen)} role="button" />
      <Collapse open={isOpen}>
        <Rail depth={0}>{children}</Rail>
      </Collapse>
    </View>
  )
}

export interface NavItemProps extends FoldProps {
  label: string
  /** Shown in a tile at the top level, and small before the words when nested. */
  icon?: NavIcon
  /** The page that is open. */
  active?: boolean
  onPress?: () => void
  /** At the end of the row, such as a Badge. */
  trailing?: ReactNode
  disabled?: boolean
  /**
   * Nested NavItems make the item fold. With `onPress` the row opens its page and the chevron folds it; without, the
   * whole row folds it.
   */
  children?: ReactNode
}

/** A page in the navigation. At the top level it carries an icon tile; inside a section it sits on the guide rail. */
export function NavItem({ label, icon, active = false, onPress, trailing, disabled, open, defaultOpen = false, onOpenChange, children }: NavItemProps) {
  const { depth } = useContext(Context)
  const nested = Children.count(children) > 0
  const lit = nested && containsActive(children)
  const [isOpen, setOpen] = useFold(open, defaultOpen, onOpenChange, lit)

  const press = () => {
    if (onPress) {
      onPress()
      if (nested && !isOpen) setOpen(true)
    } else if (nested) setOpen(!isOpen)
  }
  const fold = nested ? { expanded: isOpen, onFold: onPress ? () => setOpen(!isOpen) : undefined } : {}
  const row = depth === 0
    ? <TopRow label={label} icon={icon} selected={active} highlighted={lit} expanded={nested ? isOpen : undefined} onPress={press} disabled={disabled} trailing={trailing} role={onPress ? 'link' : 'button'} {...fold} />
    : <NestedRow label={label} icon={icon} selected={active} highlighted={lit} onPress={press} disabled={disabled} trailing={trailing} role={onPress ? 'link' : 'button'} {...fold} />

  return (
    <View>
      {row}
      {nested && (
        <Collapse open={isOpen}>
          <Rail depth={depth}>{children}</Rail>
        </Collapse>
      )}
    </View>
  )
}

/** A small heading inside a section, such as "Form inputs", that groups the pages under it. */
export function NavLabel({ children }: { children: string }) {
  const { density } = useContext(Context)
  return (
    <Text accessibilityRole="header" size="xs" weight="medium" tone="subtle"
      style={{ paddingHorizontal: NESTED_PAD, paddingTop: density === 'compact' ? 10 : 14, paddingBottom: 4, fontSize: 11, letterSpacing: 0.6, textTransform: 'uppercase' }}>
      {children}
    </Text>
  )
}

/* ---------------------------------------------------------------------------------------------------------------- */

type RowRole = 'link' | 'button'

interface RowProps {
  label: string
  icon?: NavIcon
  selected?: boolean
  /** One of its pages is open. */
  highlighted?: boolean
  /** Has a fold: true unfolded, false folded, undefined none. */
  expanded?: boolean
  /** Folds without opening the page: the chevron becomes its own button. */
  onFold?: () => void
  onPress: () => void
  disabled?: boolean
  trailing?: ReactNode
  role: RowRole
}

/** A top-level row: icon tile, words in semibold, then the trailing part and the chevron. */
function TopRow({ label, icon: Icon, selected, highlighted, expanded, onFold, onPress, disabled, trailing, role }: RowProps) {
  const { colors } = useTheme()
  const { density, indicator } = useContext(Context)
  const m = METRICS[density]
  const [hovered, setHovered] = useState(false)
  const lit = selected || highlighted
  const fill = indicator === 'fill'
  return (
    <Pressable
      accessibilityRole={role}
      accessibilityLabel={label}
      accessibilityState={{ selected: !!selected, disabled: !!disabled, ...(expanded !== undefined && !onFold ? { expanded } : {}) }}
      disabled={disabled}
      onPress={onPress}
      onHoverIn={() => setHovered(true)}
      onHoverOut={() => setHovered(false)}
      style={({ pressed }) => ({
        flexDirection: 'row', alignItems: 'center', gap: 10, minHeight: m.top, paddingLeft: PAD, paddingRight: onFold ? 0 : 10,
        borderRadius: radius.item, opacity: disabled ? 0.45 : 1,
        backgroundColor: selected && fill ? colors.accentSoft : pressed ? colors.tonal : hovered ? colors.hover : 'transparent',
      })}
    >
      {selected && !fill && <EdgeMark />}
      {Icon && (
        <View style={{ width: m.tile, height: m.tile, borderRadius: radius.control, alignItems: 'center', justifyContent: 'center', backgroundColor: selected && fill ? colors.surface : lit ? colors.accentSoft : colors.tonal }}>
          <Icon size={density === 'compact' ? 14 : 16} color={selected && !fill ? colors.accent : lit ? colors.accentInk : colors.muted} />
        </View>
      )}
      <Text size="sm" weight="semibold" numberOfLines={1} style={{ flex: 1, color: selected ? (fill ? colors.accentInk : colors.accent) : colors.ink }}>{label}</Text>
      {trailing}
      {expanded !== undefined && <Fold expanded={expanded} label={label} onFold={onFold} height={m.top} />}
    </Pressable>
  )
}

/** A row on the guide rail: the words, then the trailing part and the chevron. The open page has a mark on the rail. */
function NestedRow({ label, icon: Icon, selected, highlighted, expanded, onFold, onPress, disabled, trailing, role }: RowProps) {
  const { colors } = useTheme()
  const { density, indicator } = useContext(Context)
  const m = METRICS[density]
  const [hovered, setHovered] = useState(false)
  const fill = indicator === 'fill'
  const ink = selected ? (fill ? colors.accentInk : colors.accent) : highlighted || hovered ? colors.ink : colors.muted
  return (
    <Pressable
      accessibilityRole={role}
      accessibilityLabel={label}
      accessibilityState={{ selected: !!selected, disabled: !!disabled, ...(expanded !== undefined && !onFold ? { expanded } : {}) }}
      disabled={disabled}
      onPress={onPress}
      onHoverIn={() => setHovered(true)}
      onHoverOut={() => setHovered(false)}
      style={({ pressed }) => ({
        flexDirection: 'row', alignItems: 'center', gap: 8, minHeight: m.nested, paddingLeft: NESTED_PAD, paddingRight: onFold ? 0 : 10,
        borderRadius: radius.item, opacity: disabled ? 0.45 : 1,
        backgroundColor: selected && fill ? colors.accentSoft : pressed ? colors.tonal : hovered ? colors.hover : 'transparent',
      })}
    >
      {selected && (fill
        ? <View style={{ position: 'absolute', left: -(RAIL_PAD + 2), top: 8, bottom: 8, width: 3, borderRadius: 2, backgroundColor: colors.accent }} />
        : <EdgeMark />)}
      {Icon && <Icon size={15} color={selected ? (fill ? colors.accentInk : colors.accent) : colors.icon} />}
      <Text size="sm" weight={selected || highlighted ? 'medium' : 'regular'} numberOfLines={1} style={{ flex: 1, color: ink }}>{label}</Text>
      {trailing}
      {expanded !== undefined && <Fold expanded={expanded} label={label} onFold={onFold} height={m.nested} />}
    </Pressable>
  )
}

/**
 * The chevron: right when folded, down when unfolded. With `onFold` it is a button of its own, a full touch target at the
 * end of the row, so pressing the words still opens the page.
 */
function Fold({ expanded, label, onFold, height }: { expanded: boolean; label: string; onFold?: () => void; height: number }) {
  const { colors } = useTheme()
  const glyph = <Chevron open={expanded} color={colors.icon} />
  if (!onFold) return <View style={{ width: 16, alignItems: 'center' }}>{glyph}</View>
  return (
    <Pressable accessibilityRole="button" accessibilityLabel={`${expanded ? 'Fold' : 'Unfold'} ${label}`} accessibilityState={{ expanded }} onPress={onFold} hitSlop={4}
      style={({ pressed }) => ({ width: Math.max(36, height), alignSelf: 'stretch', alignItems: 'center', justifyContent: 'center', borderRadius: radius.item, backgroundColor: pressed ? colors.tonalHover : 'transparent' })}>
      {glyph}
    </Pressable>
  )
}

/** The `edge` mark: a short accent line at the right edge of the list, level with the open page. */
function EdgeMark() {
  const { colors } = useTheme()
  const { edgeInset } = useContext(Context)
  return <View style={{ position: 'absolute', right: -edgeInset, top: 6, bottom: 6, width: 2, borderTopLeftRadius: 2, borderBottomLeftRadius: 2, backgroundColor: colors.accent }} />
}

/** A chevron drawn with two borders (no icon set needed), turning a quarter when it unfolds. */
function Chevron({ open, color }: { open: boolean; color: string }) {
  const reduce = useReducedMotion()
  const turn = useRef(new Animated.Value(open ? 1 : 0)).current
  useEffect(() => {
    if (reduce) turn.setValue(open ? 1 : 0)
    else Animated.timing(turn, { toValue: open ? 1 : 0, duration: 200, easing: Easing.bezier(0.2, 0, 0, 1), useNativeDriver: Platform.OS !== 'web' }).start()
  }, [open, reduce, turn])
  return (
    <Animated.View style={{ width: 12, height: 12, alignItems: 'center', justifyContent: 'center', transform: [{ rotate: turn.interpolate({ inputRange: [0, 1], outputRange: ['0deg', '90deg'] }) }] }}>
      <View style={{ width: 6.5, height: 6.5, marginLeft: -2.5, borderRightWidth: 1.6, borderBottomWidth: 1.6, borderColor: color, transform: [{ rotate: '-45deg' }] }} />
    </Animated.View>
  )
}

/** The guide rail under a section or an item: a hairline at the tile's center (top level) or under the words (nested). */
function Rail({ depth, children }: { depth: number; children: ReactNode }) {
  const { colors } = useTheme()
  const ctx = useContext(Context)
  const m = METRICS[ctx.density]
  return (
    <Context.Provider value={{ ...ctx, depth: depth + 1 }}>
      <View style={{ marginLeft: depth === 0 ? PAD + m.tile / 2 : NESTED_PAD, marginTop: m.gap, paddingLeft: RAIL_PAD, gap: m.gap, borderLeftWidth: 1, borderLeftColor: colors.line }}>
        {children}
      </View>
    </Context.Provider>
  )
}

/**
 * Folds its content to nothing and back: the height and the opacity, 220ms. Folded content leaves the tree, so screen
 * readers and the Tab key skip it.
 */
function Collapse({ open, children }: { open: boolean; children: ReactNode }) {
  const reduce = useReducedMotion()
  // The fold clips its content, so it reaches out to the sidebar's edge where the `edge` mark is drawn.
  const { edgeInset } = useContext(Context)
  const t = useRef(new Animated.Value(open ? 1 : 0)).current
  const [height, setHeight] = useState(0)
  const [mounted, setMounted] = useState(open)

  useEffect(() => {
    if (open) setMounted(true)
    if (reduce) {
      t.setValue(open ? 1 : 0)
      if (!open) setMounted(false)
      return
    }
    Animated.timing(t, { toValue: open ? 1 : 0, duration: 220, easing: Easing.bezier(0.2, 0, 0, 1), useNativeDriver: false }).start(({ finished }) => {
      if (finished && !open) setMounted(false)
    })
  }, [open, reduce, t])

  if (!mounted) return null
  return (
    <Animated.View
      accessibilityElementsHidden={!open}
      importantForAccessibility={open ? 'auto' : 'no-hide-descendants'}
      pointerEvents={open ? 'auto' : 'none'}
      style={{ overflow: 'hidden', marginRight: -edgeInset, paddingRight: edgeInset, opacity: t, height: height ? t.interpolate({ inputRange: [0, 1], outputRange: [0, height] }) : open && reduce ? undefined : 0 }}
    >
      <View onLayout={(e) => setHeight(e.nativeEvent.layout.height)}>{children}</View>
    </Animated.View>
  )
}

/** Kept or own fold state, unfolding when a page inside becomes the open one. */
function useFold(open: boolean | undefined, defaultOpen: boolean, onOpenChange: ((open: boolean) => void) | undefined, activeInside: boolean) {
  const [own, setOwn] = useState(defaultOpen || activeInside)
  const isOpen = open ?? own
  const set = (next: boolean) => {
    if (open === undefined) setOwn(next)
    onOpenChange?.(next)
  }
  useEffect(() => {
    if (activeInside && !isOpen) set(true)
    // Only when the open page moves inside.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [activeInside])
  return [isOpen, set] as const
}

/** Whether a NavItem marked `active` is somewhere in these children. */
function containsActive(children: ReactNode): boolean {
  return Children.toArray(children).some((child) => {
    if (!isValidElement<{ active?: boolean; children?: ReactNode }>(child)) return false
    return !!child.props.active || containsActive(child.props.children)
  })
}
