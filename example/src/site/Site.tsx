import { useCallback, useEffect, useRef, useState, type ComponentProps, type ComponentRef, type ReactNode } from 'react'
import { Animated, BackHandler, Modal as RNModal, Platform, Pressable, ScrollView, StyleSheet, TextInput, View, useWindowDimensions, type LayoutChangeEvent, type NativeScrollEvent, type NativeSyntheticEvent, type TextInputKeyPressEvent } from 'react-native'
import { StatusBar } from 'expo-status-bar'
import { useSafeAreaInsets } from 'react-native-safe-area-context'
import { ArrowLeft, ArrowRight, Ban, ChevronRight, Plus, Boxes, ChevronDown, Component, CornerDownLeft, Hand, House, Menu, RefreshCw, Search, SearchX, Smartphone, Sparkles, SunMoon, Sun, Moon, X } from 'lucide-react-native'
import { Badge, Button, Empty, IconButton, Input, NavItem, NavList, NavSection, Segmented, Stack, Text, alpha, toast, fontStyle, radius, textScale, useReducedMotion, useTheme } from '@sarvika/drawingbook-react-native'
import { GROUPS, PAGES, pageCount, GROUP_ICONS, type PageDef } from './pages'
import { Bullets, CodeBlock, CopyButton, Eyebrow, Example, PageTitle, PropsTable, SectionTitle } from './parts'
import { PROPS } from './props'
import { ThemeSwitch } from './ThemeSwitch'
import { MOTION, Reveal, USE_NATIVE, useEntrance } from './motion'
import { PhoneFrame } from './phone'
import { OwnTheme } from './device'
import { InvoicesShowcase } from './invoices'
import Svg, { Circle, Defs, Pattern, Rect } from 'react-native-svg'

const WIDE = 1024
const SIDEBAR = 296
/** The frame (header row and body) stops growing here and centers, so a wide screen keeps the sidebar and the page together. */
const FRAME = 1440
/** From this window width, doc pages show "On this page" to the right of the page. */
const RAIL_MIN = 1280
const RAIL = 220
/** Space above the page in the scroll content (wide layout); section offsets are measured from below it. */
const PAGE_TOP = 40
/** The bar's height, as the web Drawing Book's full-width header (h-14). */
const HEADER = 56
/** The search field grows up to this width, as the web header's search field (max-w-xl). */
const SEARCH_MAX = 576
const IS_WEB = Platform.OS === 'web'
const IS_MAC = IS_WEB && typeof navigator !== 'undefined' && /Mac|iPhone|iPad/.test(navigator.platform)

function findPages(query: string): PageDef[] {
  const q = query.trim().toLowerCase()
  if (!q) return []
  return PAGES.filter((p) => [p.title, p.group, p.sub ?? ''].some((t) => t.toLowerCase().includes(q)))
}

/** What the header search needs: the text, the matches, the highlighted match and what to do with them. */
interface SearchState {
  query: string
  setQuery: (q: string) => void
  results: PageDef[]
  active: number
  setActive: (i: number) => void
  /** On phones the header swaps the brand for the search field. */
  open: boolean
  setOpen: (open: boolean) => void
  pick: (id: string) => void
  close: () => void
}

/** The demo site: a header bar with search, the page list on the left (a drawer on phones) and the page. */
export function Site() {
  const { colors, scheme } = useTheme()
  const insets = useSafeAreaInsets()
  const { width } = useWindowDimensions()
  const wide = width >= WIDE
  // The width of the page column, known before anything is laid out: window, less the sidebar and the page padding, at most 880.
  const contentWidth = Math.min(880, (wide ? Math.min(width, FRAME) - SIDEBAR - 112 : width - 40) - (Platform.OS === 'web' ? 16 : 0))
  const [history, setHistory] = useState<string[]>(['home'])
  const [drawer, setDrawer] = useState(false)
  const [query, setQueryRaw] = useState('')
  const [active, setActive] = useState(0)
  const [searchOpen, setSearchOpen] = useState(false)
  const [searchBox, setSearchBox] = useState({ x: 0, width: 0 })
  const scroll = useRef<ComponentRef<typeof ScrollView>>(null)
  const current = history[history.length - 1] ?? 'home'
  const [sections, setSections] = useState<Section[]>([])
  const [inView, setInView] = useState(0)
  // The section last picked in "On this page". A short page can't scroll it to the top, so at the bottom it stays marked.
  const picked = useRef<number | null>(null)
  const arrived = useRef(false)
  const rail = wide && width >= RAIL_MIN && current !== 'home'
  // The section in view: the last one whose top has passed a line a little below the top of the page; the last one at the very bottom.
  const onScroll = (e: NativeSyntheticEvent<NativeScrollEvent>) => {
    if (!rail || sections.length === 0) return
    const { contentOffset, layoutMeasurement, contentSize } = e.nativeEvent
    const atEnd = contentOffset.y + layoutMeasurement.height >= contentSize.height - 8
    let i = 0
    sections.forEach((s, n) => { if (s.y <= contentOffset.y + 96) i = n })
    // A pick holds while the scroll travels to it; once it has arrived, the next scroll away lets go of it.
    if (picked.current !== null) {
      const there = atEnd || Math.abs(contentOffset.y - Math.max(0, sections[picked.current].y - 16)) <= 4
      if (there) arrived.current = true
      else if (arrived.current) { picked.current = null; arrived.current = false }
    }
    const next = picked.current ?? (atEnd ? sections.length - 1 : i)
    if (next !== inView) setInView(next)
  }

  const go = useCallback((id: string) => {
    setDrawer(false)
    setSections([])
    setInView(0)
    picked.current = null
    setHistory((h) => (h[h.length - 1] === id ? h : [...h, id]))
    scroll.current?.scrollTo({ y: 0, animated: false })
  }, [])

  const close = useCallback(() => { setQueryRaw(''); setActive(0); setSearchOpen(false) }, [])
  const search: SearchState = {
    query,
    setQuery: (q) => { setQueryRaw(q); setActive(0) },
    results: findPages(query),
    active,
    setActive,
    open: searchOpen,
    setOpen: (o) => (o ? setSearchOpen(true) : close()),
    pick: (id) => { close(); go(id) },
    close,
  }

  useEffect(() => {
    const sub = BackHandler.addEventListener('hardwareBackPress', () => {
      if (query || searchOpen) { close(); return true }
      if (history.length < 2) return false
      setHistory((h) => h.slice(0, -1))
      return true
    })
    return () => sub.remove()
  }, [history.length, query, searchOpen, close])

  const page = PAGES.find((p) => p.id === current)
  const top = insets.top + HEADER

  return (
    <View style={{ flex: 1, backgroundColor: colors.canvas }}>
      <StatusBar style={scheme === 'dark' ? 'light' : 'dark'} />
      <Header wide={wide} onMenu={() => setDrawer(true)} onGo={go} search={search} onSearchBox={setSearchBox} />
      <View style={{ flex: 1, flexDirection: 'row', width: '100%', maxWidth: FRAME, alignSelf: 'center' }}>
        {wide && (
          <View style={{ width: SIDEBAR, borderRightWidth: 1, borderRightColor: colors.line }}>
            <Nav current={current} onGo={go} />
          </View>
        )}
        <ScrollView ref={scroll} style={{ flex: 1 }} onScroll={onScroll} scrollEventThrottle={32} showsVerticalScrollIndicator={false}
          contentContainerStyle={{ paddingHorizontal: wide ? 56 : 20, paddingTop: wide ? PAGE_TOP : 20, paddingBottom: 64 }}>
          <View style={{ width: '100%', maxWidth: 880, alignSelf: 'center' }}>
            {page ? <DocPage key={page.id} page={page} onGo={go} onSections={setSections} /> : <Home wide={wide} contentWidth={contentWidth} onGo={go} />}
          </View>
        </ScrollView>
        {rail && (
          <View style={{ width: RAIL }}>
            <OnThisPage sections={sections} active={inView}
              onPick={(s) => { picked.current = sections.indexOf(s); arrived.current = false; setInView(picked.current); scroll.current?.scrollTo({ y: Math.max(0, s.y - 16), animated: true }) }}
            />
          </View>
        )}
      </View>
      {query.trim() !== '' && <SearchResults search={search} top={top} left={wide ? searchBox.x : 12} width={wide ? searchBox.width : undefined} />}
      {!wide && <Drawer open={drawer} onClose={() => setDrawer(false)} onHome={() => go('home')}><Nav current={current} onGo={go} /></Drawer>}
    </View>
  )
}

/** Hover state for web and pointer devices; stays false on touch. */
function useHover() {
  const [hovered, setHovered] = useState(false)
  return { hovered, onHoverIn: () => setHovered(true), onHoverOut: () => setHovered(false) }
}

function Logo() {
  const { colors } = useTheme()
  return (
    <View style={{ width: 28, height: 28, borderRadius: radius.item, backgroundColor: colors.primary, alignItems: 'center', justifyContent: 'center', boxShadow: `inset 0 1px 0 ${alpha(colors.onPrimary, 0.18)}, 0 1px 2px ${alpha(colors.scrim, 0.2)}` }}>
      <Text size="sm" weight="semibold" style={{ color: colors.onPrimary }}>D</Text>
    </View>
  )
}

function Brand({ onPress }: { onPress: () => void }) {
  return (
    <Pressable accessibilityRole="link" accessibilityLabel="Drawing Book home" onPress={onPress} style={{ flexDirection: 'row', alignItems: 'center', gap: 10, flexShrink: 1, minWidth: 0 }}>
      <Logo />
      <View style={{ flexShrink: 1, minWidth: 0 }}>
        <Text size="base" weight="semibold" truncate>Drawing Book</Text>
        <Text size="xs" tone="subtle" mono truncate>@sarvika/drawingbook-react-native</Text>
      </View>
    </Pressable>
  )
}

/**
 * The bar across the top, as the web Drawing Book's `header-side` layout: the brand, a wide search field in the middle and
 * the theme switch. The pages are in the side menu under it, so the bar does not repeat them. On a phone: the menu button,
 * the brand, a search button and the switch.
 */
function Header({ wide, onMenu, onGo, search, onSearchBox }: {
  wide: boolean; onMenu: () => void; onGo: (id: string) => void; search: SearchState; onSearchBox: (box: { x: number; width: number }) => void
}) {
  const { colors } = useTheme()
  const insets = useSafeAreaInsets()
  const field = useRef<ComponentRef<typeof View>>(null)
  const bar = { paddingTop: insets.top, backgroundColor: colors.surface, borderBottomWidth: 1, borderBottomColor: colors.line, zIndex: 1 } as const

  // Phones: the search field takes the whole bar until it is closed.
  if (!wide && search.open) {
    return (
      <View style={bar}>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8, height: HEADER, paddingHorizontal: 12 }}>
          <View style={{ flex: 1 }}><SearchField search={search} autoFocus /></View>
          <Pressable accessibilityRole="button" onPress={search.close} hitSlop={8} style={{ paddingHorizontal: 6, height: 36, justifyContent: 'center' }}>
            <Text size="sm" weight="medium" tone="ink-2">Cancel</Text>
          </Pressable>
        </View>
      </View>
    )
  }

  return (
    <View style={bar}>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: wide ? 24 : 8, height: HEADER, paddingHorizontal: wide ? 20 : 12, width: '100%', maxWidth: FRAME, alignSelf: 'center' }}>
        {!wide && <HeaderIcon label="Open menu" onPress={onMenu}><Menu size={20} color={colors.ink2} /></HeaderIcon>}
        <Brand onPress={() => onGo('home')} />
        {wide ? (
          <View style={{ flex: 1, minWidth: 0, alignItems: 'center' }}>
            <View ref={field} style={{ width: '100%', maxWidth: SEARCH_MAX }}
              onLayout={() => field.current?.measureInWindow((x, _y, width) => onSearchBox({ x, width }))}>
              <SearchField search={search} shortcut />
            </View>
          </View>
        ) : (
          <>
            <View style={{ flex: 1 }} />
            <Pressable accessibilityRole="button" accessibilityLabel="Search" onPress={() => search.setOpen(true)} hitSlop={4}
              style={({ pressed }) => ({ width: 36, height: 36, borderRadius: radius.control, alignItems: 'center', justifyContent: 'center', backgroundColor: pressed ? colors.tonal : colors.hover })}>
              <Search size={16} color={colors.subtle} />
            </Pressable>
          </>
        )}
        <ThemeSwitch />
      </View>
    </View>
  )
}

/** The header's search field, as the web one: a soft gray fill with the shortcut, lifting to the surface with the accent ring when focused. */
function SearchField({ search, shortcut, autoFocus }: { search: SearchState; shortcut?: boolean; autoFocus?: boolean }) {
  const { colors, fonts } = useTheme()
  const input = useRef<ComponentRef<typeof TextInput>>(null)
  const [focused, setFocused] = useState(false)
  const { hovered, ...hover } = useHover()

  // "/" or Ctrl/Cmd+K focuses the search on the web.
  useEffect(() => {
    if (!shortcut || !IS_WEB || typeof document === 'undefined') return
    const onKey = (e: KeyboardEvent) => {
      const tag = (e.target as HTMLElement | null)?.tagName
      const typing = tag === 'INPUT' || tag === 'TEXTAREA'
      if ((e.key === '/' && !typing) || (e.key.toLowerCase() === 'k' && (e.metaKey || e.ctrlKey))) {
        e.preventDefault()
        input.current?.focus()
      }
    }
    document.addEventListener('keydown', onKey)
    return () => document.removeEventListener('keydown', onKey)
  }, [shortcut])

  const onKeyPress = (e: TextInputKeyPressEvent) => {
    const { key } = e.nativeEvent
    const n = search.results.length
    if (key === 'ArrowDown' && n) { e.preventDefault(); search.setActive((search.active + 1) % n) }
    else if (key === 'ArrowUp' && n) { e.preventDefault(); search.setActive((search.active - 1 + n) % n) }
    else if (key === 'Escape') { search.close(); input.current?.blur() }
  }

  return (
    <View {...hover} style={{ flexDirection: 'row', alignItems: 'center', gap: 8, height: 36, paddingLeft: 12, paddingRight: 8, borderRadius: radius.control,
      backgroundColor: focused ? colors.surface : colors.hover,
      boxShadow: focused ? `0 0 0 1px ${colors.accent}, 0 0 0 4px ${alpha(colors.accent, 0.15)}` : undefined }}>
      <Search size={16} color={focused || hovered ? colors.ink : colors.subtle} />
      <TextInput ref={input} value={search.query} onChangeText={search.setQuery} placeholder="Search or jump to…" placeholderTextColor={hovered && !focused ? colors.ink2 : colors.subtle}
        accessibilityLabel="Search pages" autoFocus={autoFocus} autoCorrect={false} autoCapitalize="none" returnKeyType="go" selectionColor={colors.accent}
        onFocus={() => setFocused(true)} onBlur={() => setFocused(false)} onKeyPress={onKeyPress}
        onSubmitEditing={() => { const p = search.results[search.active]; if (p) { search.pick(p.id); input.current?.blur() } }}
        style={[{ flex: 1, minWidth: 0, height: '100%', color: colors.ink, ...textScale.sm }, fontStyle(fonts, 'regular'), IS_WEB && { outlineStyle: 'solid', outlineWidth: 0 }]} />
      {search.query
        ? <Pressable accessibilityRole="button" accessibilityLabel="Clear the search" onPress={() => { search.setQuery(''); input.current?.focus() }} hitSlop={8}
            style={{ width: 22, height: 22, alignItems: 'center', justifyContent: 'center' }}><X size={14} color={colors.icon} /></Pressable>
        : shortcut && IS_WEB && !focused ? <Kbd>{IS_MAC ? '⌘K' : 'Ctrl K'}</Kbd> : null}
    </View>
  )
}

/** The matches under the search field: icon, title and where the page sits. Tapping outside closes it. */
function SearchResults({ search, top, left, width }: { search: SearchState; top: number; left: number; width?: number }) {
  const { colors, shadows, scheme } = useTheme()
  const { results, active, query } = search
  return (
    <>
      <Pressable accessible={false} onPress={search.close}
        style={{ position: 'absolute', top, left: 0, right: 0, bottom: 0, backgroundColor: width ? 'transparent' : alpha(colors.scrim, scheme === 'dark' ? 0.5 : 0.2) }} />
      <View accessibilityRole="list" style={{ position: 'absolute', top: top + 8, left, ...(width ? { width } : { right: 12 }), maxHeight: 420,
        borderRadius: radius.float, backgroundColor: colors.surface, boxShadow: shadows.dialog, overflow: 'hidden' }}>
        {results.length ? (
          <ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={{ padding: 6 }}>
            {results.map((p, i) => <ResultRow key={p.id} page={p} active={i === active} onHover={() => search.setActive(i)} onPress={() => search.pick(p.id)} />)}
          </ScrollView>
        ) : (
          <Stack align="center" gap={2} style={{ paddingVertical: 28, paddingHorizontal: 16 }}>
            <SearchX size={20} color={colors.icon} />
            <Text size="sm" tone="muted" align="center">No pages match “{query.trim()}”</Text>
          </Stack>
        )}
        {IS_WEB && results.length > 0 && (
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 14, paddingHorizontal: 14, paddingVertical: 8, borderTopWidth: 1, borderTopColor: colors.lineSoft, backgroundColor: colors.panel }}>
            <Stack direction="row" align="center" gap={1.5}><Kbd>↑↓</Kbd><Text size="xs" tone="subtle">to move</Text></Stack>
            <Stack direction="row" align="center" gap={1.5}><Kbd><CornerDownLeft size={11} color={colors.subtle} /></Kbd><Text size="xs" tone="subtle">to open</Text></Stack>
            <Stack direction="row" align="center" gap={1.5}><Kbd>esc</Kbd><Text size="xs" tone="subtle">to close</Text></Stack>
          </View>
        )}
      </View>
    </>
  )
}

function ResultRow({ page, active, onHover, onPress }: { page: PageDef; active: boolean; onHover: () => void; onPress: () => void }) {
  const { colors } = useTheme()
  const Icon = page.icon
  return (
    <Pressable accessibilityRole="link" onPress={onPress} onHoverIn={onHover}
      style={({ pressed }) => ({ flexDirection: 'row', alignItems: 'center', gap: 12, minHeight: 48, paddingHorizontal: 10, borderRadius: radius.item, backgroundColor: pressed ? colors.accentSoftHover : active ? colors.accentSoft : 'transparent' })}>
      <View style={{ width: 28, height: 28, borderRadius: radius.control, alignItems: 'center', justifyContent: 'center', backgroundColor: active ? colors.surface : colors.tonal }}>
        <Icon size={14} color={active ? colors.accentInk : colors.muted} />
      </View>
      <View style={{ flex: 1 }}>
        <Text size="sm" weight="medium" style={{ color: active ? colors.accentInk : colors.ink }}>{page.title}</Text>
        <Text size="xs" tone="subtle">{[page.group, page.sub].filter(Boolean).join(' · ')}</Text>
      </View>
      {active && <ArrowRight size={14} color={colors.accentInk} />}
    </Pressable>
  )
}

function HeaderIcon({ label, onPress, children }: { label: string; onPress: () => void; children: ReactNode }) {
  const { colors } = useTheme()
  return (
    <Pressable accessibilityRole="button" accessibilityLabel={label} onPress={onPress} hitSlop={6}
      style={({ pressed }) => ({ width: 36, height: 36, borderRadius: radius.item, alignItems: 'center', justifyContent: 'center', backgroundColor: pressed ? colors.hover : 'transparent' })}>
      {children}
    </Pressable>
  )
}


function Kbd({ children }: { children: ReactNode }) {
  const { colors } = useTheme()
  return (
    <View style={{ minWidth: 20, height: 20, paddingHorizontal: 5, borderRadius: radius.chip, borderWidth: 1, borderColor: colors.line, backgroundColor: colors.surface, alignItems: 'center', justifyContent: 'center' }}>
      {typeof children === 'string' ? <Text size="xs" mono tone="subtle" style={{ fontSize: 11 }}>{children}</Text> : children}
    </View>
  )
}

/**
 * The page list, from the library's NavList: Home, then one section a group. Components sorts its pages by kind: a kind
 * with several pages folds into an item, a kind with one page is a plain row, so the list stays short and scannable.
 */
function Nav({ current, onGo }: { current: string; onGo: (id: string) => void }) {
  const page = (p: PageDef) => <NavItem key={p.id} label={p.title} active={current === p.id} onPress={() => onGo(p.id)} />
  return (
    <ScrollView style={{ flex: 1 }} showsVerticalScrollIndicator={false} contentContainerStyle={{ paddingLeft: 24, paddingRight: 16, paddingTop: 24, paddingBottom: 40 }}>
      <NavList label="Drawing Book pages" edgeInset={16}>
        <NavItem label="Home" icon={House} active={current === 'home'} onPress={() => onGo('home')} />
        {GROUPS.map((g) => {
          const pages = PAGES.filter((p) => p.group === g)
          const kinds = [...new Set(pages.map((p) => p.sub ?? ''))]
          return (
            <NavSection key={g} title={g} icon={GROUP_ICONS[g]}>
              {kinds.flatMap((k) => {
                const inKind = pages.filter((p) => (p.sub ?? '') === k)
                return !k || inKind.length === 1 ? inKind.map(page) : [<NavItem key={k} label={k} defaultOpen>{inKind.map(page)}</NavItem>]
              })}
            </NavSection>
          )
        })}
      </NavList>
    </ScrollView>
  )
}

function Drawer({ open, onClose, onHome, children }: { open: boolean; onClose: () => void; onHome: () => void; children: ReactNode }) {
  const { colors, scheme } = useTheme()
  const insets = useSafeAreaInsets()
  const x = useRef(new Animated.Value(-320)).current
  const [shown, setShown] = useState(open)

  useEffect(() => {
    if (open) setShown(true)
    Animated.timing(x, { toValue: open ? 0 : -320, duration: 200, useNativeDriver: !IS_WEB }).start(() => { if (!open) setShown(false) })
  }, [open, x])

  return (
    <RNModal visible={open || shown} transparent animationType="none" onRequestClose={onClose} statusBarTranslucent>
      <Pressable accessible={false} onPress={onClose} style={{ position: 'absolute', inset: 0, backgroundColor: alpha(colors.scrim, scheme === 'dark' ? 0.6 : 0.3) }} />
      <Animated.View accessibilityViewIsModal style={{ position: 'absolute', top: 0, bottom: 0, left: 0, width: 300, maxWidth: '85%', backgroundColor: colors.sidebar, paddingTop: insets.top, paddingBottom: insets.bottom, boxShadow: '0 10px 40px rgba(0, 0, 0, 0.25)', transform: [{ translateX: x }] }}>
        <Stack direction="row" align="center" gap={3} style={{ height: HEADER, paddingLeft: 16, paddingRight: 8, borderBottomWidth: 1, borderBottomColor: colors.line }}>
          <View style={{ flex: 1 }}><Brand onPress={onHome} /></View>
          <HeaderIcon label="Close menu" onPress={onClose}><X size={20} color={colors.ink2} /></HeaderIcon>
        </Stack>
        {children}
      </Animated.View>
    </RNModal>
  )
}

function DocPage({ page, onGo, onSections }: { page: PageDef; onGo: (id: string) => void; onSections: (list: Section[]) => void }) {
  const i = PAGES.indexOf(page)
  const prev = PAGES[i - 1]
  const next = PAGES[i + 1]
  const props = PROPS[page.id]
  const titles = [...(page.imports ? ['Import'] : []), ...page.examples.map((e) => e.title), ...(props ? ['Props'] : []), ...(page.whenToUse ? ['When to use'] : [])]
  // Where each section starts inside the body, and where the body starts in the page, both from layout.
  const [body, setBody] = useState(0)
  const [at, setAt] = useState<Record<string, number>>({})
  const mark = (title: string) => (e: LayoutChangeEvent) => {
    const y = e.nativeEvent.layout.y
    setAt((m) => (m[title] === y ? m : { ...m, [title]: y }))
  }
  useEffect(() => {
    if (titles.some((t) => at[t] === undefined)) return
    onSections(titles.map((title) => ({ title, y: PAGE_TOP + body + at[title] })))
  }, [at, body]) // eslint-disable-line react-hooks/exhaustive-deps
  return (
    <View>
      {/* No entrance animation on doc pages: they open straight away. Home keeps its reveal. */}
      <PageTitle eyebrow={[page.group, page.sub].filter(Boolean).join(' · ')} title={page.title} description={page.description} file={page.file} />
      <View>
      <View onLayout={(e) => setBody(e.nativeEvent.layout.y)}>
      {page.imports && (
        <View onLayout={mark('Import')}>
          <Example title="Import" code={`import { ${page.imports.join(', ')} } from '@sarvika/drawingbook-react-native${page.subpath ?? ''}'`} lang="TSX" />
        </View>
      )}
      {page.examples.map((e) => (
        <View key={e.title} onLayout={mark(e.title)}>
          {e.render
            ? <Example title={e.title} note={e.note} code={e.code} screen={e.screen} stage={e.stage} tryHint={e.tryHint}><e.render /></Example>
            : <Example title={e.title} note={e.note} code={e.code} lang={e.lang} file={e.file} />}
        </View>
      ))}
      {props && (
        <View onLayout={mark('Props')}>
          <SectionTitle title="Props" />
          <View style={{ gap: 20 }}>{props.map((t) => <PropsTable key={t.component} component={props.length > 1 || t.component.includes('(') ? t.component : undefined} props={t.props} />)}</View>
        </View>
      )}
      {page.whenToUse && <View onLayout={mark('When to use')}><SectionTitle title="When to use" /><Bullets items={page.whenToUse} /></View>}
      </View>
      <Pager prev={prev} next={next} onGo={onGo} />
      </View>
    </View>
  )
}

/** Previous and next pages: one quiet row under a hairline, the title in full and an arrow that moves on hover. */
function Pager({ prev, next, onGo }: { prev?: PageDef; next?: PageDef; onGo: (id: string) => void }) {
  const { colors } = useTheme()
  return (
    <View style={{ flexDirection: 'row', justifyContent: 'space-between', gap: 16, marginTop: 48, paddingTop: 20, borderTopWidth: 1, borderTopColor: colors.line }}>
      {prev ? <PagerLink dir="prev" page={prev} onGo={onGo} /> : <View />}
      {next ? <PagerLink dir="next" page={next} onGo={onGo} /> : <View />}
    </View>
  )
}

function PagerLink({ dir, page, onGo }: { dir: 'prev' | 'next'; page: PageDef; onGo: (id: string) => void }) {
  const { colors } = useTheme()
  const { hovered, ...hover } = useHover()
  const next = dir === 'next'
  const Arrow = next ? ArrowRight : ArrowLeft
  const ink = hovered ? colors.accent : colors.ink
  return (
    <Pressable accessibilityRole="link" accessibilityLabel={`${next ? 'Next' : 'Previous'} page: ${page.title}`} onPress={() => onGo(page.id)} {...hover}
      style={({ pressed }) => ({ flexShrink: 1, flexDirection: next ? 'row-reverse' : 'row', alignItems: 'center', gap: 12, paddingVertical: 6, opacity: pressed ? 0.7 : 1 })}>
      <View style={{ width: 32, height: 32, borderRadius: 16, alignItems: 'center', justifyContent: 'center', borderWidth: 1,
        borderColor: hovered ? colors.accent : colors.line, backgroundColor: hovered ? colors.accentSoft : 'transparent',
        transform: [{ translateX: hovered ? (next ? 2 : -2) : 0 }] }}>
        <Arrow size={14} color={hovered ? colors.accentInk : colors.muted} />
      </View>
      <View style={{ alignItems: next ? 'flex-end' : 'flex-start', flexShrink: 1 }}>
        <Text size="xs" tone="subtle">{next ? 'Next' : 'Previous'}</Text>
        <Text size="sm" weight="semibold" truncate style={{ color: ink }}>{page.title}</Text>
      </View>
    </Pressable>
  )
}

/** A section of a doc page and where it starts in the scroll content. */
interface Section { title: string; y: number }

/** "On this page": the page's sections, the one in view marked with the accent and a line on the left edge. */
function OnThisPage({ sections, active, onPick }: { sections: Section[]; active: number; onPick: (s: Section) => void }) {
  const { colors } = useTheme()
  if (sections.length === 0) return null
  return (
    <View accessibilityRole="navigation" accessibilityLabel="On this page" style={{ paddingTop: 40, paddingRight: 24, gap: 12 }}>
      <Text size="xs" weight="semibold" tone="subtle">On this page</Text>
      <View style={{ borderLeftWidth: 1, borderLeftColor: colors.line }}>
        {sections.map((s, i) => <TocLink key={s.title} title={s.title} on={i === active} onPress={() => onPick(s)} />)}
      </View>
    </View>
  )
}

function TocLink({ title, on, onPress }: { title: string; on: boolean; onPress: () => void }) {
  const { colors } = useTheme()
  const { hovered, ...hover } = useHover()
  return (
    <Pressable accessibilityRole="link" accessibilityState={{ selected: on }} onPress={onPress} {...hover}
      style={{ marginLeft: -1, paddingLeft: 13, paddingVertical: 5, borderLeftWidth: 2, borderLeftColor: on ? colors.accent : 'transparent' }}>
      <Text size="sm" weight={on ? 'medium' : 'regular'} style={{ color: on ? colors.accent : hovered ? colors.ink : colors.muted }}>{title}</Text>
    </Pressable>
  )
}

const FEATURES: { icon: typeof Smartphone; title: string; body: string; proof: Proof }[] = [
  { icon: Smartphone, title: 'Native, not a web view', body: 'Built on View, Pressable and TextInput, with no native modules of its own, so it works in Expo apps and in bare React Native 0.79 or later (new architecture).', proof: 'native' },
  { icon: RefreshCw, title: 'One source of tokens', body: 'Colors, type, corners and shadows are generated from the tokens of @sarvika/drawingbook. A test fails when they fall behind, so web and native cannot drift apart.', proof: 'tokens' },
  { icon: SunMoon, title: 'Light and dark built in', body: 'ThemeProvider follows the phone or a mode you set. Colors are named by their job (canvas, surface, ink, accent), so your own screens switch too.', proof: 'themes' },
  { icon: Hand, title: 'Accessible by default', body: 'Touch targets of at least 44 px, roles, states and labels for screen readers, and every animation follows the "reduce motion" setting.', proof: 'access' },
]

const STEPS: { title: string; note: string; lang: 'Shell' | 'TSX'; file?: string; code: string }[] = [
  { title: 'Install', note: 'React 19 and React Native 0.79 or later. Expo and bare apps alike.', lang: 'Shell', code: 'npm install @sarvika/drawingbook-react-native' },
  {
    title: 'Wrap the app once',
    lang: 'TSX',
    file: 'App.tsx',
    note: 'ThemeProvider gives every screen its colors and fonts; Toaster shows the toasts. Fonts are optional.',
    code: `import { ThemeProvider, Toaster, geistFonts } from '@sarvika/drawingbook-react-native'

export default function App() {
  return (
    <ThemeProvider mode="system" fonts={geistFonts}>
      <Navigation />
      <Toaster />
    </ThemeProvider>
  )
}`,
  },
  {
    title: 'Build screens',
    lang: 'TSX',
    file: 'screens/Hours.tsx',
    note: 'Components and colors come from the same package, named as on the web.',
    code: `import { Button, Card, Text, toast, useTheme } from '@sarvika/drawingbook-react-native'

function Hours() {
  const { colors } = useTheme()
  return (
    <View style={{ flex: 1, padding: 16, backgroundColor: colors.canvas }}>
      <Card title="This week" note="Logged so far">
        <Text size="2xl" weight="semibold" tabular>32h 15m</Text>
      </Card>
      <Button variant="primary" onPress={() => toast.success('Saved')}>Log time</Button>
    </View>
  )
}`,
  },
]

const plural = (n: number, one: string) => `${n} ${one}${n === 1 ? '' : 's'}`

function Home({ wide, contentWidth, onGo }: { wide: boolean; contentWidth: number; onGo: (id: string) => void }) {
  const { colors, shadows } = useTheme()
  const components = pageCount('Components')
  // Words and phone side by side once the page has room for both; below that the buttons sit under the words.
  // Decided from the window size, so the first frame already has the final layout (no measuring, no jump).
  const split = contentWidth >= 720
  return (
    <View>
      {/* What it is: the words on the left; on a wide page the phone stands on the right and runs off the bottom edge of the panel. */}
      <View style={{ flexDirection: 'row', minHeight: split ? 384 : undefined, marginBottom: 32, borderRadius: 24, overflow: 'hidden',
          backgroundColor: colors.panel, borderWidth: 1, borderColor: colors.line }}>
        <DotGrid />
        <Stack gap={3} style={{ flex: 1, minWidth: 0, justifyContent: 'center', paddingVertical: split ? 44 : 28, paddingLeft: split ? 48 : 20, paddingRight: split ? 32 : 20 }}>
          <Reveal index={0} style={{ alignSelf: 'flex-start' }}><Eyebrow tag="Open source" icon={Sparkles} short="React Native UI kit">Design system for React Native</Eyebrow></Reveal>
          <Reveal index={1}><Text size="display" weight="semibold">Drawing Book</Text></Reveal>
          <Reveal index={2}>
            <Text size="lg" tone="muted" style={{ maxWidth: 560 }}>
              An open-source design system for iOS and Android apps, by Sarvika. The same color tokens, type scale, corners and component names as the web package @sarvika/drawingbook, built on native elements.
            </Text>
          </Reveal>
          {!split && (
            <Reveal index={3}><Stack direction="row" gap={2} wrap style={{ marginTop: 8 }}>
              <LiveButton variant="primary" arrow onPress={() => onGo('about')}>Get started</LiveButton>
              <LiveButton onPress={() => onGo('button')}>Browse components</LiveButton>
            </Stack></Reveal>
          )}
          {/* The one command to start with, and what it needs. */}
          <Reveal index={split ? 3 : 4} style={{ alignSelf: 'flex-start', maxWidth: '100%', marginTop: 12 }}>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10, paddingLeft: 14, paddingRight: 5, height: 40,
            borderRadius: radius.control, backgroundColor: colors.surface, borderWidth: 1, borderColor: colors.line }}>
            <Text size="sm" mono tone="subtle">$</Text>
            <Text size="sm" mono truncate style={{ flexShrink: 1 }}>{INSTALL}</Text>
            <View style={{ width: 1, alignSelf: 'stretch', marginVertical: 9, marginLeft: 4, backgroundColor: colors.line }} />
            <CopyButton text={INSTALL} label="Copy install command" />
          </View>
          </Reveal>
          <Reveal index={split ? 4 : 5}><Text size="xs" tone="subtle">Requires React Native 0.79 or later and React 19 · MIT licence</Text></Reveal>
        </Stack>
        {split && (
          <View style={{ width: 272 + 56 }}>
            <View style={{ position: 'absolute', top: 36, left: 0 }}><PhonePreview onGo={onGo} /></View>
          </View>
        )}
      </View>

      {/* A screen built with it */}
      <Reveal index={5}>
        <InvoicesShowcase compact={contentWidth < 640} onGo={onGo} />
      </Reveal>

      {/* Why */}
      <SectionTitle title="Why Drawing Book" note="One design language for web and mobile apps, with the work of keeping them alike done for you." />
      {/* Four reasons in one panel, split by hairlines: two columns when there is room, one on phones. */}
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', borderRadius: radius.float, backgroundColor: colors.surface, boxShadow: shadows.card, overflow: 'hidden' }}>
        {FEATURES.map((f, i) => {
          const two = contentWidth >= 640
          return (
            <View key={f.title} style={{ width: two ? '50%' : '100%', padding: wide ? 28 : 20, gap: 16,
              borderTopWidth: (two ? i >= 2 : i > 0) ? 1 : 0, borderLeftWidth: two && i % 2 ? 1 : 0, borderColor: colors.lineSoft }}>
              <Stack direction="row" align="center" gap={3}>
                <View style={{ width: 36, height: 36, borderRadius: radius.item, backgroundColor: colors.accentSoft, alignItems: 'center', justifyContent: 'center' }}>
                  <f.icon size={18} color={colors.accentInk} />
                </View>
                <Text weight="semibold" style={{ flex: 1 }}>{f.title}</Text>
              </Stack>
              <Text size="sm" tone="muted" style={{ flex: 1 }}>{f.body}</Text>
              <FeatureProof kind={f.proof} />
            </View>
          )
        })}
      </View>

      {/* How */}
      <SectionTitle title="Start in three steps" />
      <View>
        {STEPS.map((s, i) => {
          const last = i === STEPS.length - 1
          return (
            <View key={s.title} style={{ flexDirection: 'row', gap: wide ? 20 : 14 }}>
              {/* The number, and the line that joins it to the next step. */}
              <View style={{ alignItems: 'center', width: 28 }}>
                <View style={{ width: 28, height: 28, borderRadius: 14, backgroundColor: colors.surface, borderWidth: 1, borderColor: colors.line, alignItems: 'center', justifyContent: 'center' }}>
                  <Text size="sm" weight="semibold" tabular>{i + 1}</Text>
                </View>
                {!last && <View style={{ flex: 1, width: 1, marginVertical: 6, backgroundColor: colors.line }} />}
              </View>
              <View style={{ flex: 1, minWidth: 0, paddingTop: 3, paddingBottom: last ? 0 : 32, gap: 12 }}>
                <Stack gap={1}>
                  <Text weight="semibold">{s.title}</Text>
                  <Text size="sm" tone="muted" style={{ maxWidth: 620 }}>{s.note}</Text>
                </Stack>
                <CodeBlock code={s.code} lang={s.lang} file={s.file} />
              </View>
            </View>
          )
        })}
      </View>

      {/* Where */}
      <SectionTitle title="What is here" note="In the order most people read them." />
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 12 }}>
        {GROUPS.map((g, i) => <GroupCard key={g} group={g} step={i + 1} onGo={onGo} />)}
      </View>

      {/* Scope */}
      <View style={{ marginTop: 28, flexDirection: 'row', gap: 12, padding: 16, borderRadius: radius.float, borderWidth: 1, borderColor: colors.line, backgroundColor: colors.panel }}>
        <Ban size={16} color={colors.icon} style={{ marginTop: 2 }} />
        <Text size="sm" tone="muted" style={{ flex: 1 }}>
          <Text size="sm" weight="medium" tone="ink-2">Not in this package: </Text>
          what only works with a mouse and a keyboard, such as data tables, the command palette, keyboard shortcuts and hover cards. Those stay in the web package.
        </Text>
      </View>
    </View>
  )
}


/**
 * A button that answers the pointer: it lifts on hover, sinks on press, and its arrow slides forward.
 * Springs run on the native driver on iOS and Android; reduced motion keeps it still.
 */
function LiveButton({ arrow, ...props }: ComponentProps<typeof Button> & { arrow?: boolean }) {
  const { colors } = useTheme()
  const reduce = useReducedMotion()
  const lift = useRef(new Animated.Value(0)).current
  const press = useRef(new Animated.Value(0)).current
  const to = (v: Animated.Value, value: number) => {
    if (reduce) return v.setValue(0)
    Animated.spring(v, { toValue: value, speed: 30, bounciness: 0, useNativeDriver: USE_NATIVE }).start()
  }
  const ink = props.variant === 'primary' ? colors.onPrimary : colors.ink
  return (
    <Animated.View style={{
      borderRadius: radius.control,
      transform: [
        { translateY: lift.interpolate({ inputRange: [0, 1], outputRange: [0, -2] }) },
        { scale: press.interpolate({ inputRange: [0, 1], outputRange: [1, 0.96] }) },
      ],
      boxShadow: props.variant === 'primary' ? `0 8px 18px -10px ${alpha(colors.primary, 0.7)}` : undefined,
    }}>
      <Button {...props}
        iconEnd={arrow ? (
          <Animated.View style={{ transform: [{ translateX: lift.interpolate({ inputRange: [0, 1], outputRange: [0, 4] }) }] }}>
            <ArrowRight size={14} color={ink} />
          </Animated.View>
        ) : undefined}
        onHoverIn={() => to(lift, 1)}
        onHoverOut={() => { to(lift, 0); to(press, 0) }}
        onPressIn={() => { to(press, 1); to(lift, 1) }}
        onPressOut={() => { to(press, 0); if (!IS_WEB) to(lift, 0) }}
      />
    </Animated.View>
  )
}

/**
 * A phone drawn with the library itself: a bezel, the status bar with the real time, and a small app screen
 * whose two buttons open the site. It rises into view when the page opens. The phone has its own theme: it follows
 * the site's switch, and its own button changes only the phone.
 */
function PhonePreview({ onGo }: { onGo: (id: string) => void }) {
  const enter = useEntrance(MOTION.stagger * 2, 760)
  return (
    <Animated.View style={{ width: 272, opacity: enter.interpolate({ inputRange: [0, 0.4, 1], outputRange: [0, 1, 1] }),
      transform: [
        { perspective: 1200 },
        { translateY: enter.interpolate({ inputRange: [0, 1], outputRange: [40, 0] }) },
        { rotateX: enter.interpolate({ inputRange: [0, 1], outputRange: ['12deg', '0deg'] }) },
        { scale: enter.interpolate({ inputRange: [0, 1], outputRange: [0.96, 1] }) },
      ] }}>
      <OwnTheme><PhoneApp onGo={onGo} /></OwnTheme>
    </Animated.View>
  )
}

/** The phone's own Light and Dark button, as an app would have it: it changes only the phone, not the site. */
function PhoneThemeButton() {
  const { scheme, setMode, colors } = useTheme()
  const dark = scheme === 'dark'
  return (
    <IconButton size="sm" label={dark ? 'Light theme in the phone' : 'Dark theme in the phone'} onPress={() => setMode(dark ? 'light' : 'dark')}
      icon={dark ? <Sun size={14} color={colors.ink} /> : <Moon size={14} color={colors.ink} />} />
  )
}

/** The app screen in the hero phone, in the phone's own theme. */
function PhoneApp({ onGo }: { onGo: (id: string) => void }) {
  const { colors } = useTheme()
  return (
      <PhoneFrame height={560} label="Drawing Book on a phone">
          {/* The app. */}
          <View style={{ paddingHorizontal: 16, paddingTop: 8, paddingBottom: 18, gap: 14 }}>
            <Reveal index={6}>
              <Stack direction="row" align="center" gap={2}>
                <View style={{ width: 24, height: 24, borderRadius: radius.control, backgroundColor: colors.primary, alignItems: 'center', justifyContent: 'center' }}>
                  <Text size="xs" weight="semibold" style={{ color: colors.onPrimary }}>D</Text>
                </View>
                <Text size="sm" weight="semibold" style={{ flex: 1 }}>Drawing Book</Text>
                <PhoneThemeButton />
              </Stack>
            </Reveal>
            <Reveal index={7}>
              <Stack gap={1}>
                <Text size="xl" weight="semibold">Ready-made UI for your mobile apps</Text>
                <Text size="xs" tone="muted" style={{ marginTop: 2 }}>Buttons, inputs, sheets, toasts and more, in light and dark themes.</Text>
              </Stack>
            </Reveal>
            <Reveal index={8}>
              <Stack gap={2} style={{ marginTop: 4 }}>
                <LiveButton variant="primary" block arrow onPress={() => onGo('about')}>Get started</LiveButton>
                <LiveButton block onPress={() => onGo('button')}>Browse components</LiveButton>
              </Stack>
            </Reveal>
          </View>
      </PhoneFrame>
  )
}

const INSTALL = 'npm install @sarvika/drawingbook-react-native'

const PREVIEW = 4

/**
 * One part of the site: what it covers, its first pages as links, and a way into the rest.
 * The card itself is not a button, so each page row can be its own link.
 */
function GroupCard({ group, step, onGo }: { group: string; step: number; onGo: (id: string) => void }) {
  const { colors, shadows } = useTheme()
  const pages = PAGES.filter((p) => p.group === group)
  const Icon = GROUP_ICONS[group]!
  const more = pages.length - PREVIEW
  return (
    <View style={{ flexGrow: 1, flexBasis: 240, borderRadius: radius.float, backgroundColor: colors.surface, boxShadow: shadows.card, overflow: 'hidden' }}>
      <View style={{ padding: 20, paddingBottom: 14, gap: 12 }}>
        <Stack direction="row" align="center" justify="space-between">
          <View style={{ width: 36, height: 36, borderRadius: radius.item, backgroundColor: colors.accentSoft, alignItems: 'center', justifyContent: 'center' }}>
            <Icon size={18} color={colors.accentInk} />
          </View>
          <Text size="xs" mono tone="subtle">{String(step).padStart(2, '0')}</Text>
        </Stack>
        <Stack gap={1}>
          <Text size="lg" weight="semibold">{group}</Text>
          <Text size="sm" tone="muted">{GROUP_NOTES[group]}</Text>
        </Stack>
      </View>

      {/* The first pages, each a link. */}
      <View style={{ flex: 1, paddingHorizontal: 8, paddingBottom: 8 }}>
        {pages.slice(0, PREVIEW).map((p) => (
          <Pressable key={p.id} accessibilityRole="link" onPress={() => onGo(p.id)}
            style={({ pressed, hovered }: { pressed: boolean; hovered?: boolean }) => ({
              flexDirection: 'row', alignItems: 'center', gap: 10, height: 34, paddingHorizontal: 12, borderRadius: radius.item,
              backgroundColor: pressed ? colors.tonal : hovered ? colors.hover : 'transparent',
            })}>
            {({ hovered }: { pressed: boolean; hovered?: boolean }) => (
              <>
                <Text size="sm" style={{ flex: 1 }} truncate tone={hovered ? 'ink' : 'ink-2'}>{p.title}</Text>
                <ChevronRight size={14} color={hovered ? colors.ink : colors.subtle} />
              </>
            )}
          </Pressable>
        ))}
      </View>

      {/* Into the rest of the part. */}
      <Pressable accessibilityRole="link" onPress={() => onGo(pages[0]!.id)}
        style={({ pressed, hovered }: { pressed: boolean; hovered?: boolean }) => ({
          flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', height: 44, paddingHorizontal: 20,
          borderTopWidth: 1, borderTopColor: colors.lineSoft, backgroundColor: pressed ? colors.tonal : hovered ? colors.hover : colors.panel,
        })}>
        {({ hovered }: { pressed: boolean; hovered?: boolean }) => (
          <>
            <Text size="sm" weight="medium" tone="accent">Open {group.toLowerCase()}</Text>
            <Stack direction="row" align="center" gap={1.5}>
              {more > 0 && <Text size="xs" tone="subtle">{`+${more} more`}</Text>}
              <View style={{ transform: [{ translateX: hovered ? 3 : 0 }] }}><ArrowRight size={14} color={colors.accent} /></View>
            </Stack>
          </>
        )}
      </Pressable>
    </View>
  )
}

type Proof = 'native' | 'tokens' | 'themes' | 'access'

/** A small, real illustration under each reason: the primitives, the token colors, both themes, a touch target. */
function FeatureProof({ kind }: { kind: Proof }) {
  const { colors } = useTheme()
  const chip = (label: string) => (
    <View key={label} style={{ paddingHorizontal: 8, height: 24, justifyContent: 'center', borderRadius: radius.chip, borderWidth: 1, borderColor: colors.line, backgroundColor: colors.panel }}>
      <Text size="xs" mono tone="ink-2">{label}</Text>
    </View>
  )
  if (kind === 'native') return <Stack direction="row" gap={1.5} wrap>{['<View>', '<Pressable>', '<TextInput>'].map(chip)}</Stack>
  if (kind === 'tokens') {
    const swatches = [colors.primary, colors.accent, colors.ink2, colors.muted, colors.line, colors.canvas]
    return (
      <Stack direction="row" align="center" gap={3}>
        <View style={{ flexDirection: 'row' }}>
          {swatches.map((c, i) => (
            <View key={i} style={{ width: 22, height: 22, borderRadius: 11, marginLeft: i ? -6 : 0, backgroundColor: c, borderWidth: 2, borderColor: colors.surface }} />
          ))}
        </View>
      </Stack>
    )
  }
  if (kind === 'themes') {
    const mini = (dark: boolean) => (
      <View style={{ flex: 1, maxWidth: 140, height: 52, borderRadius: radius.control, padding: 10, gap: 6, justifyContent: 'center',
        backgroundColor: dark ? '#18181B' : '#FFFFFF', borderWidth: 1, borderColor: dark ? '#2E2E33' : colors.line }}>
        <View style={{ width: '70%', height: 6, borderRadius: 3, backgroundColor: dark ? '#EFEFF2' : '#18181B' }} />
        <View style={{ width: '45%', height: 6, borderRadius: 3, backgroundColor: dark ? '#71717A' : '#A1A1AA' }} />
      </View>
    )
    return <Stack direction="row" gap={2}>{mini(false)}{mini(true)}</Stack>
  }
  return (
    <Stack direction="row" align="center" gap={3}>
      <View style={{ width: 44, height: 44, borderRadius: radius.control, borderWidth: 1, borderStyle: 'dashed', borderColor: colors.accent, alignItems: 'center', justifyContent: 'center', backgroundColor: alpha(colors.accent, 0.06) }}>
        <View style={{ width: 20, height: 20, borderRadius: 10, backgroundColor: colors.accent }} />
      </View>
      <Text size="xs" tone="subtle">44 × 44 px minimum touch target</Text>
    </Stack>
  )
}

/** A faint dot grid behind the hero, drawn once with an SVG pattern. */
function DotGrid() {
  const { colors } = useTheme()
  return (
    <Svg pointerEvents="none" width="100%" height="100%" style={StyleSheet.absoluteFill}>
      <Defs>
        <Pattern id="hero-dots" width={20} height={20} patternUnits="userSpaceOnUse">
          <Circle cx={1} cy={1} r={1} fill={colors.line} />
        </Pattern>
      </Defs>
      <Rect width="100%" height="100%" fill="url(#hero-dots)" />
    </Svg>
  )
}

const GROUP_NOTES: Record<string, string> = {
  'Getting started': 'What the package is, how to install it, and how to find your way around this site.',
  Setup: 'A command line that creates or sets up an app, the tested versions, and doctor.',
  Foundations: 'Color, type, corners, shadows and the light and dark themes.',
  Components: 'Buttons, form inputs, badges, feedback, dialogs, sheets and layout.',
  Integrations: 'Parts that need a native package: swipe actions, blur, transitions, long lists and notifications.',
}
