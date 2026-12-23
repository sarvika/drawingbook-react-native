import { useCallback, useEffect, useRef, useState, type ReactNode } from 'react'
import { AccessibilityInfo, FlatList, Platform, Pressable, View, type DimensionValue, type StyleProp, type ViewStyle } from 'react-native'
import { alpha } from '../theme/color'
import { useReducedMotion } from '../theme/motion'
import { useTheme } from '../theme/ThemeProvider'

/*
 * Swiper: pages side by side, one at a time, built on FlatList's paging. It needs nothing installed. For a native
 * pager (ViewPager2 on Android, UIPageViewController-like paging on iOS), see the react-native-pager-view guide.
 */

/** The page a scroll offset rests on: the nearest whole page, kept within 0 … count - 1. */
export function pageAt(offset: number, width: number, count: number): number {
  if (width <= 0 || count <= 0) return 0
  return Math.min(count - 1, Math.max(0, Math.round(offset / width)))
}

/** The page after `index` for autoplay: the next one, or back to the first after the last when `loop`. */
export function nextPage(index: number, count: number, loop: boolean): number | null {
  if (count <= 1) return null
  if (index < count - 1) return index + 1
  return loop ? 0 : null
}

/** Whether a screen reader is on. Autoplay stops for it, as moving content is hard to follow by ear. */
function useScreenReader(): boolean {
  const [on, setOn] = useState(false)
  useEffect(() => {
    let alive = true
    AccessibilityInfo.isScreenReaderEnabled().then((v) => alive && setOn(v))
    const sub = AccessibilityInfo.addEventListener('screenReaderChanged', setOn)
    return () => {
      alive = false
      sub.remove()
    }
  }, [])
  return on
}

export interface SwiperProps<T> {
  /** One entry per page. */
  items: readonly T[]
  renderItem: (item: T, index: number) => ReactNode
  keyExtractor?: (item: T, index: number) => string
  /** Names the pages for screen readers, such as "Photos". Default "Slides". */
  label?: string
  /** The page shown, for a controlled swiper. Leave out to let it keep its own. */
  index?: number
  /** The first page, when uncontrolled. Default 0. */
  initialIndex?: number
  onIndexChange?: (index: number) => void
  /** The height of the pages. Leave out with `aspectRatio` or let the content decide. */
  height?: DimensionValue
  /** Width / height of a page, such as 16 / 9. */
  aspectRatio?: number
  /** Page dots under the pages. Default true. */
  dots?: boolean
  /** Previous and next buttons over the pages. Default on the web only, where there is no swipe. */
  arrows?: boolean
  /**
   * Turns pages on their own every so many milliseconds (at least 2000). Stops while a finger is on it, when the phone
   * asks for less motion, and while a screen reader is on.
   */
  autoplay?: number
  /** After the last page, autoplay goes back to the first. Default true. */
  loop?: boolean
  style?: StyleProp<ViewStyle>
  testID?: string
}

/**
 * Pages side by side, one at a time: swipe, tap a dot, or on the web use the arrows. Screen readers get the dots as one
 * adjustable control ("Photos, 2 of 5"): swipe up or down on it to turn the page.
 */
export function Swiper<T>({
  items, renderItem, keyExtractor, label = 'Slides', index: controlled, initialIndex = 0, onIndexChange,
  height, aspectRatio, dots = true, arrows = Platform.OS === 'web', autoplay, loop = true, style, testID,
}: SwiperProps<T>) {
  const { colors } = useTheme()
  const reduced = useReducedMotion()
  const reader = useScreenReader()
  const list = useRef<FlatList<T>>(null)
  const [size, setSize] = useState({ width: 0, height: 0 })
  const width = size.width
  // With a set height or aspect ratio, pages take the measured height; otherwise their content decides.
  const sized = height !== undefined || aspectRatio !== undefined
  const count = items.length
  const [own, setOwn] = useState(() => Math.min(Math.max(0, initialIndex), Math.max(0, count - 1)))
  const index = Math.min(controlled ?? own, Math.max(0, count - 1))
  // The page the list rests on now, so a scroll that ends on the same page does not report a change.
  const resting = useRef(index)
  const [touching, setTouching] = useState(false)

  const scrollTo = useCallback((i: number, animated: boolean) => {
    if (width > 0) list.current?.scrollToOffset({ offset: i * width, animated })
  }, [width])

  const select = useCallback((i: number, from: 'scroll' | 'press') => {
    if (i === resting.current) return
    resting.current = i
    if (controlled === undefined) setOwn(i)
    onIndexChange?.(i)
    if (from === 'press') scrollTo(i, !reduced)
  }, [controlled, onIndexChange, scrollTo, reduced])

  // A controlled index set from outside moves the list.
  useEffect(() => {
    if (index !== resting.current) {
      resting.current = index
      scrollTo(index, !reduced)
    }
  }, [index, scrollTo, reduced])

  // Keep the page in view when the width changes, such as on rotation.
  useEffect(() => { scrollTo(resting.current, false) }, [width, scrollTo])

  const playing = !!autoplay && !touching && !reduced && !reader && count > 1
  useEffect(() => {
    if (!playing) return
    const id = setTimeout(() => {
      const next = nextPage(resting.current, count, loop)
      if (next !== null) select(next, 'press')
    }, Math.max(2000, autoplay ?? 0))
    return () => clearTimeout(id)
  }, [playing, autoplay, count, loop, select, index])

  const go = (step: 1 | -1) => {
    const i = index + step
    if (i >= 0 && i < count) select(i, 'press')
  }

  return (
    <View testID={testID} style={style}>
      <View
        onLayout={(e) => { const { width: w, height: h } = e.nativeEvent.layout; setSize((o) => (o.width === w && o.height === h ? o : { width: w, height: h })) }}
        style={{ height, aspectRatio, overflow: 'hidden' }}
        onTouchStart={() => setTouching(true)}
        onTouchEnd={() => setTouching(false)}
        onTouchCancel={() => setTouching(false)}
      >
        {width > 0 && (
          <FlatList
            ref={list}
            testID={testID ? `${testID}-list` : undefined}
            data={items}
            horizontal
            pagingEnabled
            showsHorizontalScrollIndicator={false}
            bounces={false}
            keyExtractor={keyExtractor ?? ((_, i) => String(i))}
            initialScrollIndex={index > 0 ? index : undefined}
            getItemLayout={(_, i) => ({ length: width, offset: width * i, index: i })}
            initialNumToRender={Math.min(count, index + 2)}
            windowSize={3}
            scrollEventThrottle={32}
            onScroll={(e) => select(pageAt(e.nativeEvent.contentOffset.x, width, count), 'scroll')}
            renderItem={({ item, index: i }) => (
              <View
                style={{ width, height: sized ? size.height : undefined }}
                // Pages out of view are hidden from screen readers, so reading stays on the page shown.
                accessibilityElementsHidden={i !== index}
                importantForAccessibility={i === index ? 'auto' : 'no-hide-descendants'}
              >
                {renderItem(item, i)}
              </View>
            )}
          />
        )}
        {arrows && count > 1 && (
          <>
            <PageArrow dir="left" disabled={index === 0} onPress={() => go(-1)} />
            <PageArrow dir="right" disabled={index === count - 1} onPress={() => go(1)} />
          </>
        )}
      </View>
      {dots && count > 1 && (
        <View
          accessible
          accessibilityRole="adjustable"
          accessibilityLabel={label}
          accessibilityValue={{ min: 1, max: count, now: index + 1, text: `${index + 1} of ${count}` }}
          accessibilityActions={[{ name: 'increment' }, { name: 'decrement' }]}
          onAccessibilityAction={(e) => go(e.nativeEvent.actionName === 'increment' ? 1 : -1)}
          style={{ flexDirection: 'row', justifyContent: 'center', alignItems: 'center', gap: 2, paddingTop: 8 }}
        >
          {items.map((_, i) => (
            <Pressable
              key={i}
              onPress={() => select(i, 'press')}
              hitSlop={{ top: 8, bottom: 8 }}
              // Each dot is its own button on the web; on phones the group above speaks for them.
              {...(Platform.OS === 'web' ? { accessibilityRole: 'button' as const, accessibilityLabel: `Show ${i + 1} of ${count}` } : { accessible: false })}
              style={{ padding: 4 }}
            >
              <View
                testID={i === index ? 'swiper-dot-current' : undefined}
                style={{
                  height: 6, borderRadius: 3, width: i === index ? 18 : 6,
                  backgroundColor: i === index ? colors.accent : colors.lineStrong,
                }}
              />
            </Pressable>
          ))}
        </View>
      )}
    </View>
  )
}

function PageArrow({ dir, disabled, onPress }: { dir: 'left' | 'right'; disabled: boolean; onPress: () => void }) {
  const { colors, scheme, shadows } = useTheme()
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={dir === 'left' ? 'Previous' : 'Next'}
      accessibilityState={{ disabled }}
      disabled={disabled}
      onPress={onPress}
      style={({ pressed, hovered }: { pressed: boolean; hovered?: boolean }) => ({
        position: 'absolute', top: '50%', marginTop: -18, [dir]: 10,
        width: 36, height: 36, borderRadius: 18, alignItems: 'center', justifyContent: 'center',
        backgroundColor: alpha(colors.surface, pressed ? 1 : hovered ? 0.96 : scheme === 'dark' ? 0.8 : 0.88),
        boxShadow: shadows.menu, opacity: disabled ? 0 : 1,
      })}
    >
      <View style={{
        width: 8, height: 8, borderLeftWidth: 1.75, borderBottomWidth: 1.75, borderColor: colors.ink,
        transform: [{ rotate: dir === 'left' ? '45deg' : '-135deg' }], marginLeft: dir === 'left' ? 3 : -3,
      }} />
    </Pressable>
  )
}

