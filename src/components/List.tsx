import { Children, isValidElement, useCallback, useContext, useEffect, useRef, type ReactElement, type ReactNode, type Ref } from 'react'
import {
  ActivityIndicator, FlatList, Pressable, SectionList, View,
  type FlatListProps, type ListRenderItem, type SectionListData, type SectionListProps, type SectionListRenderItem, type StyleProp, type ViewStyle,
} from 'react-native'
import { opacity } from '../theme/opacity'
import { useTheme } from '../theme/ThemeProvider'
import { radius } from '../theme/tokens.generated'
import { Button } from './Button'
import { ThemedRefresh } from './Layout'
import { RowActionsContext, rowActionProps } from './rowActions'
import { Empty, Skeleton } from './States'
import { Stack } from './Stack'
import { Text } from './Text'

/** Rows inside a rounded card (`inset`, as in settings screens) or edge to edge with hairlines (`plain`). */
export type ListVariant = 'inset' | 'plain'

const ROW_X = 14

/* ------------------------------------------------------------------------------------------------------------------ */
/* Rows                                                                                                                */
/* ------------------------------------------------------------------------------------------------------------------ */

export interface ListItemProps {
  title?: ReactNode
  /** A second line under the title, cut to one line. Pass a Text of your own for more. */
  subtitle?: ReactNode
  /** Before the text: an icon, an avatar or a checkbox. */
  leading?: ReactNode
  /** After the text: a badge, a switch or a button. */
  trailing?: ReactNode
  /** A value at the right, in muted text: "On", "3 items". */
  value?: string
  /** A chevron at the right, for a row that opens another screen. */
  chevron?: boolean
  /** In place of title and subtitle, for a row with a layout of its own. */
  children?: ReactNode
  onPress?: () => void
  onLongPress?: () => void
  disabled?: boolean
  /** The row is the chosen one: an accent tint, and the selected state for screen readers. */
  selected?: boolean
  /** `danger` for a destructive row such as Delete account. */
  tone?: 'default' | 'danger'
  /** Read by screen readers. Default the title and subtitle when they are text. */
  accessibilityLabel?: string
  testID?: string
}

function Chevron({ color }: { color: string }) {
  return (
    <View style={{ width: 8, height: 8, borderTopWidth: 1.75, borderRightWidth: 1.75, borderColor: color, borderRadius: 1, transform: [{ rotate: '45deg' }], marginRight: 3 }} />
  )
}

/** One row of a list: text with an optional leading and trailing part, pressable when it has onPress. */
export function ListItem({
  title, subtitle, leading, trailing, value, chevron, children, onPress, onLongPress, disabled, selected, tone = 'default', accessibilityLabel, testID,
}: ListItemProps) {
  const { colors } = useTheme()
  const label = accessibilityLabel ?? ([title, subtitle].filter((t) => typeof t === 'string').join(', ') || undefined)
  // Actions from a SwipeRow around, for screen readers.
  const extra = rowActionProps(useContext(RowActionsContext))
  const body = (
    <>
      {leading}
      {children !== undefined ? <View style={{ flex: 1 }}>{children}</View> : (
        <View style={{ flex: 1, gap: 2 }}>
          {typeof title === 'string' ? <Text size="sm" weight="medium" tone={tone === 'danger' ? 'bad' : 'ink'} truncate>{title}</Text> : title}
          {typeof subtitle === 'string' ? <Text size="xs" tone="subtle" truncate>{subtitle}</Text> : subtitle}
        </View>
      )}
      {value !== undefined && <Text size="sm" tone="muted" truncate style={{ maxWidth: '45%' }}>{value}</Text>}
      {trailing}
      {chevron && <Chevron color={colors.faint} />}
    </>
  )
  const row: ViewStyle = {
    flexDirection: 'row', alignItems: 'center', gap: 12, minHeight: subtitle ? 60 : 48, paddingHorizontal: ROW_X, paddingVertical: 10,
    opacity: disabled ? opacity.disabled : 1,
  }
  if (!onPress && !onLongPress) {
    // A row with screen-reader actions must be one element to carry them.
    const focus = extra.accessibilityActions ? { accessible: true, accessibilityLabel: label, ...extra } : null
    return <View testID={testID} {...focus} style={[row, selected && { backgroundColor: colors.accentSoft }]}>{body}</View>
  }
  return (
    <Pressable
      testID={testID}
      accessibilityRole="button"
      accessibilityLabel={label}
      accessibilityState={{ disabled: !!disabled, selected: !!selected }}
      disabled={disabled}
      onPress={onPress}
      onLongPress={onLongPress}
      {...extra}
      style={({ pressed, hovered }: { pressed: boolean; hovered?: boolean }) => [
        row,
        { backgroundColor: pressed ? colors.tonal : selected ? colors.accentSoft : hovered ? colors.hover : 'transparent' },
      ]}
    >
      {body}
    </Pressable>
  )
}

/** The hairline between two rows, from the text's left edge in a card, edge to edge in a plain list. */
export function ListSeparator({ variant = 'inset' }: { variant?: ListVariant }) {
  const { colors } = useTheme()
  return <View style={{ height: 1, backgroundColor: colors.lineSoft, marginLeft: variant === 'inset' ? ROW_X : 0 }} />
}

/** A small title over a group or a section of a list, with an optional action at the right. */
export function ListHeader({ title, action }: { title: ReactNode; action?: ReactNode }) {
  return (
    <Stack direction="row" align="center" justify="space-between" gap={2} style={{ paddingHorizontal: 4, minHeight: 28 }}>
      {typeof title === 'string' ? <Text size="xs" weight="medium" tone="subtle" accessibilityRole="header">{title}</Text> : title}
      {action}
    </Stack>
  )
}

export interface ListGroupProps {
  /** A small title above the group. */
  header?: ReactNode
  /** A note under the group. */
  footer?: ReactNode
  /** The rows: ListItem, or any view. A hairline goes between them. */
  children?: ReactNode
  /** Default `inset`. */
  variant?: ListVariant
  style?: StyleProp<ViewStyle>
}

/** A few rows that do not come from data, such as a settings screen: a card of rows with hairlines between them. */
export function ListGroup({ header, footer, children, variant = 'inset', style }: ListGroupProps) {
  const { colors } = useTheme()
  const rows = Children.toArray(children).filter(isValidElement) as ReactElement[]
  return (
    <View style={[{ gap: 6 }, style]}>
      {header !== undefined && (typeof header === 'string' ? <ListHeader title={header} /> : header)}
      <View
        style={variant === 'inset'
          ? { borderRadius: radius.float, backgroundColor: colors.surface, borderWidth: 1, borderColor: colors.lineSoft, overflow: 'hidden' }
          : { backgroundColor: colors.surface, borderTopWidth: 1, borderBottomWidth: 1, borderColor: colors.lineSoft }}
      >
        {rows.map((row, i) => (
          <View key={row.key ?? i}>
            {i > 0 && <ListSeparator variant={variant} />}
            {row}
          </View>
        ))}
      </View>
      {footer !== undefined && (typeof footer === 'string' ? <Text size="xs" tone="subtle" style={{ paddingHorizontal: 4 }}>{footer}</Text> : footer)}
    </View>
  )
}

/* ------------------------------------------------------------------------------------------------------------------ */
/* Loading, empty, error and paging                                                                                    */
/* ------------------------------------------------------------------------------------------------------------------ */

/** Gray rows in the shape of list rows, while the first page loads. Hidden from screen readers. */
export function ListSkeleton({ rows = 6, variant = 'inset' }: { rows?: number; variant?: ListVariant }) {
  const { colors } = useTheme()
  return (
    <View
      accessibilityLabel="Loading"
      style={variant === 'inset' ? { borderRadius: radius.float, backgroundColor: colors.surface, borderWidth: 1, borderColor: colors.lineSoft, overflow: 'hidden' } : undefined}
    >
      {Array.from({ length: rows }, (_, i) => (
        <View key={i}>
          {i > 0 && <ListSeparator variant={variant} />}
          <Stack direction="row" align="center" gap={3} style={{ minHeight: 60, paddingHorizontal: ROW_X }}>
            <Skeleton shape="circle" height={32} />
            <Stack grow gap={2}>
              <Skeleton width={`${60 - (i % 3) * 12}%`} />
              <Skeleton width="35%" height={10} />
            </Stack>
          </Stack>
        </View>
      ))}
    </View>
  )
}

export interface ListFooterProps {
  /** The next page is loading. */
  loadingMore?: boolean
  /** Loading failed: the message, with Retry when onRetry is given. */
  error?: ReactNode
  onRetry?: () => void
  /** There is another page. Default true. */
  hasMore?: boolean
  /** With `loadMore="button"`: loads the next page. */
  onLoadMore?: () => void
  /** `auto` loads the next page at the end of the list; `button` shows Load more. Default `auto`. */
  loadMore?: 'auto' | 'button'
  /** Under the last page, such as "That's everything". */
  endText?: string
}

/** The end of a paged list: a spinner while the next page loads, the error with Retry, Load more, or the end note. */
export function ListFooter({ loadingMore, error, onRetry, hasMore = true, onLoadMore, loadMore = 'auto', endText }: ListFooterProps) {
  const { colors } = useTheme()
  let body: ReactNode = null
  if (error) {
    body = (
      <Stack direction="row" align="center" justify="center" gap={3} wrap>
        {typeof error === 'string' ? <Text size="sm" tone="bad">{error}</Text> : error}
        {onRetry && <Button size="sm" onPress={onRetry}>Retry</Button>}
      </Stack>
    )
  } else if (loadingMore) {
    body = <ActivityIndicator accessibilityLabel="Loading more" color={colors.subtle} />
  } else if (hasMore && loadMore === 'button' && onLoadMore) {
    body = <Button size="sm" variant="ghost" onPress={onLoadMore}>Load more</Button>
  } else if (!hasMore && endText) {
    body = <Text size="xs" tone="faint" align="center">{endText}</Text>
  }
  if (body === null) return null
  return <View style={{ paddingVertical: 16, alignItems: 'center' }}>{body}</View>
}

interface DataStateProps extends ListFooterProps {
  /** Default `plain`. */
  variant?: ListVariant
  /** The first page is loading: skeleton rows in place of the empty state. */
  loading?: boolean
  /** How many skeleton rows. Default 6. */
  skeletonRows?: number
  /** Shown when there are no items and nothing is loading. */
  empty?: ReactNode
  /** Pull to refresh. */
  refreshing?: boolean
  onRefresh?: () => void
  /** A footer of your own, above the paging footer. */
  footer?: ReactNode
}

/** The parts List and SectionedList share: the empty and loading states, the footer, refresh and paging. */
function useDataState(p: DataStateProps, count: number, onEndReached?: ((info: { distanceFromEnd: number }) => void) | null) {
  const { loading, error, hasMore = true, loadingMore, onLoadMore, loadMore = 'auto' } = p
  // FlatList can report the end several times before the app marks the page as loading: ask once per page.
  const asked = useRef(false)
  useEffect(() => {
    asked.current = false
  }, [count, loadingMore, error])

  const endReached = useCallback(
    (info: { distanceFromEnd: number }) => {
      onEndReached?.(info)
      if (loadMore !== 'auto' || !onLoadMore || !hasMore || loading || loadingMore || error || count === 0 || asked.current) return
      asked.current = true
      onLoadMore()
    },
    [onEndReached, loadMore, onLoadMore, hasMore, loading, loadingMore, error, count],
  )

  let emptyState: ReactNode = null
  if (loading) emptyState = <ListSkeleton rows={p.skeletonRows} variant={p.variant ?? 'plain'} />
  else if (error)
    emptyState = (
      <Empty
        tone="bad"
        title={typeof error === 'string' ? error : 'Could not load'}
        action={p.onRetry ? <Button onPress={p.onRetry}>Retry</Button> : undefined}
      />
    )
  else emptyState = p.empty ?? null

  const footer = count === 0 ? <>{p.footer}</> : (
    <>
      {p.footer}
      <ListFooter {...p} />
    </>
  )
  return {
    ListEmptyComponent: emptyState ? <>{emptyState}</> : undefined,
    ListFooterComponent: footer,
    refreshControl: p.onRefresh ? <ThemedRefresh refreshing={!!p.refreshing} onRefresh={p.onRefresh} /> : undefined,
    onEndReached: endReached,
  }
}

/** The look of one row in an inset card: the card's corners and sides on its first and last rows. */
function insetRow(colors: { surface: string; lineSoft: string }, first: boolean, last: boolean): ViewStyle {
  return {
    backgroundColor: colors.surface,
    borderColor: colors.lineSoft,
    borderLeftWidth: 1,
    borderRightWidth: 1,
    borderTopWidth: first ? 1 : 0,
    borderBottomWidth: last ? 1 : 0,
    borderTopLeftRadius: first ? radius.float : 0,
    borderTopRightRadius: first ? radius.float : 0,
    borderBottomLeftRadius: last ? radius.float : 0,
    borderBottomRightRadius: last ? radius.float : 0,
    overflow: 'hidden',
  }
}

/* ------------------------------------------------------------------------------------------------------------------ */
/* List (FlatList)                                                                                                     */
/* ------------------------------------------------------------------------------------------------------------------ */

export interface ListProps<T>
  extends Omit<FlatListProps<T>, 'refreshing' | 'onRefresh' | 'refreshControl' | 'ListEmptyComponent' | 'ListFooterComponent'>,
    DataStateProps {
  ref?: Ref<FlatList<T>>
  /** Hairlines between the rows. Default true. */
  separators?: boolean
}

/**
 * A FlatList with the library's look and the states every data list needs: skeleton rows on the first load, the empty
 * state, an error with Retry, pull to refresh, and paging (at the end of the list, or with Load more).
 */
export function List<T>({
  ref, data, renderItem, variant = 'plain', separators = true, onEndReached, contentContainerStyle,
  loading, skeletonRows, empty, error, onRetry, refreshing, onRefresh, hasMore, loadingMore, onLoadMore, loadMore, endText, footer,
  ...rest
}: ListProps<T>) {
  const { colors } = useTheme()
  const count = data ? (data as ArrayLike<T>).length : 0
  const state = useDataState(
    { variant, loading, skeletonRows, empty, error, onRetry, refreshing, onRefresh, hasMore, loadingMore, onLoadMore, loadMore, endText, footer },
    count,
    onEndReached,
  )
  const inset = variant === 'inset'
  const render: ListRenderItem<T> | null | undefined = renderItem
    ? (info) => {
        const item = renderItem(info)
        if (!inset) return item
        return <View style={insetRow(colors, info.index === 0, info.index === count - 1)}>{item}</View>
      }
    : renderItem
  return (
    <FlatList
      ref={ref}
      data={loading && count === 0 ? [] : data}
      renderItem={render}
      ItemSeparatorComponent={separators ? () => <View style={inset ? insetRow(colors, false, false) : undefined}><ListSeparator variant={variant} /></View> : undefined}
      keyboardShouldPersistTaps="handled"
      contentContainerStyle={[inset && { padding: 16 }, count === 0 && { flexGrow: 1 }, contentContainerStyle]}
      {...state}
      {...rest}
    />
  )
}

/* ------------------------------------------------------------------------------------------------------------------ */
/* SectionedList (SectionList)                                                                                         */
/* ------------------------------------------------------------------------------------------------------------------ */

export interface ListSection<T> {
  /** Shown as the section's header unless renderSectionHeader is given. */
  title?: string
  data: readonly T[]
  key?: string
}

export interface SectionedListProps<T, S extends ListSection<T> = ListSection<T>>
  extends Omit<SectionListProps<T, S>, 'sections' | 'refreshing' | 'onRefresh' | 'refreshControl' | 'ListEmptyComponent' | 'ListFooterComponent'>,
    DataStateProps {
  ref?: Ref<SectionList<T, S>>
  sections: readonly SectionListData<T, S>[]
  /** Hairlines between the rows. Default true. */
  separators?: boolean
}

/**
 * A SectionList with the library's look: a small header over each section and, with `variant="inset"`, each section in
 * a card. The same loading, empty, error, refresh and paging states as List.
 */
export function SectionedList<T, S extends ListSection<T> = ListSection<T>>({
  ref, sections, renderItem, renderSectionHeader, variant = 'plain', separators = true, onEndReached, contentContainerStyle, stickySectionHeadersEnabled,
  loading, skeletonRows, empty, error, onRetry, refreshing, onRefresh, hasMore, loadingMore, onLoadMore, loadMore, endText, footer,
  ...rest
}: SectionedListProps<T, S>) {
  const { colors } = useTheme()
  const count = sections.reduce((n, s) => n + s.data.length, 0)
  const state = useDataState(
    { variant, loading, skeletonRows, empty, error, onRetry, refreshing, onRefresh, hasMore, loadingMore, onLoadMore, loadMore, endText, footer },
    count,
    onEndReached,
  )
  const inset = variant === 'inset'
  const render: SectionListRenderItem<T, S> | undefined = renderItem
    ? (info) => {
        const item = renderItem(info)
        if (!inset) return item
        return <View style={insetRow(colors, info.index === 0, info.index === info.section.data.length - 1)}>{item}</View>
      }
    : undefined
  const header: SectionedListProps<T, S>['renderSectionHeader'] =
    renderSectionHeader ??
    (({ section }) =>
      section.title ? (
        <View style={{ paddingTop: inset ? 16 : 12, paddingBottom: 6, paddingHorizontal: inset ? 0 : 10, backgroundColor: inset ? undefined : colors.canvas }}>
          <ListHeader title={section.title} />
        </View>
      ) : null)
  return (
    <SectionList<T, S>
      ref={ref}
      sections={count === 0 ? [] : sections}
      renderItem={render}
      renderSectionHeader={header}
      stickySectionHeadersEnabled={stickySectionHeadersEnabled ?? !inset}
      ItemSeparatorComponent={separators ? () => <View style={inset ? insetRow(colors, false, false) : undefined}><ListSeparator variant={variant} /></View> : undefined}
      keyboardShouldPersistTaps="handled"
      contentContainerStyle={[inset && { paddingHorizontal: 16, paddingBottom: 16 }, count === 0 && { flexGrow: 1 }, contentContainerStyle]}
      {...state}
      {...rest}
    />
  )
}
