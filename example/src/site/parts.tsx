import { useEffect, useRef, useState, useSyncExternalStore, type ComponentType, type ReactNode } from 'react'
import { AccessibilityInfo, Animated, Platform, Pressable, ScrollView, View, useWindowDimensions } from 'react-native'
import * as Clipboard from 'expo-clipboard'
import { Check, Code2, Copy, FileCode, Hand, WrapText, type LucideProps } from 'lucide-react-native'
import { Badge, Stack, Text, alpha, radius, useReducedMotion, useTheme } from '@sarvika/drawingbook-react-native'
import { MOTION, USE_NATIVE } from './motion'
import { DevicePreview, useDeviceFrame, type ScreenDef } from './device'

/** The page title block: where it sits, the title, one line about it, its state and its source file. */
export function PageTitle({ eyebrow, title, description, file }: { eyebrow?: string; title: string; description: string; file?: string }) {
  const { colors } = useTheme()
  return (
    <Stack gap={2} style={{ marginBottom: 4 }}>
      {eyebrow && <Text size="sm" tone="muted">{eyebrow}</Text>}
      <Stack direction="row" align="center" gap={3} wrap>
        <Text size="2xl" weight="semibold" style={{ flexShrink: 1 }}>{title}</Text>
        {file && <View><Badge tone="green">Stable</Badge></View>}
      </Stack>
      <Text size="sm" tone="muted">{description}</Text>
      {file && (
        <Stack direction="row" align="center" gap={1.5}>
          <FileCode size={14} color={colors.subtle} />
          <Text size="xs" tone="muted" mono>{file}</Text>
        </Stack>
      )}
    </Stack>
  )
}

/** A heading inside a page, with an optional line under it. */
export function SectionTitle({ title, note }: { title: string; note?: string }) {
  return (
    <Stack gap={1} style={{ marginTop: 28, marginBottom: 12 }}>
      <Text size="lg" weight="semibold">{title}</Text>
      {note && <Text size="sm" tone="muted">{note}</Text>}
    </Stack>
  )
}

/**
 * A small icon button that copies text. The copy icon crossfades to a check for a moment,
 * and screen readers hear "Copied". `onDark` for use on the console block.
 */
export function CopyButton({ text, label, onDark = false }: { text: string; label: string; onDark?: boolean }) {
  const { colors } = useTheme()
  const reduce = useReducedMotion()
  const [copied, setCopied] = useState(false)
  const done = useRef(new Animated.Value(0)).current
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined)
  useEffect(() => () => clearTimeout(timer.current), [])
  const show = (on: boolean) => {
    setCopied(on)
    if (reduce) return done.setValue(on ? 1 : 0)
    Animated.timing(done, { toValue: on ? 1 : 0, duration: 180, easing: MOTION.easing, useNativeDriver: USE_NATIVE }).start()
  }
  const copy = async () => {
    await Clipboard.setStringAsync(text)
    AccessibilityInfo.announceForAccessibility('Copied')
    show(true)
    clearTimeout(timer.current)
    timer.current = setTimeout(() => show(false), 1600)
  }
  // `at` is the value of `done` at which the icon is fully shown: 0 for the copy icon, 1 for the check.
  const icon = (at: 0 | 1, node: ReactNode) => (
    <Animated.View style={{ position: 'absolute',
      opacity: done.interpolate({ inputRange: [0, 1], outputRange: at ? [0, 1] : [1, 0] }),
      transform: [{ scale: done.interpolate({ inputRange: [0, 1], outputRange: at ? [0.6, 1] : [1, 0.6] }) }] }}>{node}</Animated.View>
  )
  const hover = onDark ? 'rgba(255, 255, 255, 0.08)' : colors.hover
  const press = onDark ? 'rgba(255, 255, 255, 0.14)' : colors.tonal
  return (
    <Pressable accessibilityRole="button" accessibilityLabel={copied ? 'Copied' : label} onPress={copy} hitSlop={6}
      style={({ pressed, hovered }: { pressed: boolean; hovered?: boolean }) => ({
        width: 30, height: 30, borderRadius: radius.control, alignItems: 'center', justifyContent: 'center',
        backgroundColor: pressed ? press : hovered ? hover : 'transparent',
      })}>
      {icon(0, <Copy size={14} color={onDark ? colors.onConsoleMuted : colors.icon} />)}
      {icon(1, <Check size={14} color={onDark ? SYNTAX.tag : colors.accentInk} strokeWidth={2.5} />)}
    </Pressable>
  )
}

/** Syntax colors on the console, which is dark in both themes. */
const SYNTAX = {
  plain: '#E6E6EA',
  keyword: '#FF7B9C',
  string: '#A5D6FF',
  tag: '#7EE7A8',
  attr: '#79C0FF',
  fn: '#D2A8FF',
  comment: '#8B8B94',
  number: '#FFB86B',
  punct: '#9A9AA5',
} as const
type Tone = keyof typeof SYNTAX

const TSX_TOKENS = new RegExp([
  String.raw`(\/\/.*$)`, // comment
  String.raw`('(?:[^'\\]|\\.)*'|"(?:[^"\\]|\\.)*"|\`[^\`]*\`)`, // string
  String.raw`\b(import|from|export|default|function|return|const|let|var|await|async|if|else|new|type|interface)\b`, // keyword
  String.raw`(<\/?)([A-Za-z][\w.]*)`, // JSX tag
  String.raw`\b([a-zA-Z_]\w*)(?==)`, // attribute
  String.raw`\b([a-zA-Z_]\w*)(?=\()`, // call
  String.raw`\b(\d+(?:\.\d+)?)\b`, // number
  String.raw`([{}()[\]<>/=;,.]+)`, // punctuation
].join('|'), 'g')

/** Splits one line of TSX or shell into colored runs. Small on purpose: enough for short examples. */
function highlight(line: string, lang: string): { text: string; tone: Tone }[] {
  if (lang === 'Output') return [{ text: line, tone: line.startsWith('✗') ? 'string' : 'plain' }]
  if (lang === 'Shell') {
    if (line.startsWith('#')) return [{ text: line, tone: 'comment' }]
    const [cmd = '', ...rest] = line.split(' ')
    return [{ text: cmd, tone: 'fn' }, { text: rest.length ? ' ' + rest.join(' ') : '', tone: 'plain' }]
  }
  const out: { text: string; tone: Tone }[] = []
  let last = 0
  for (const m of line.matchAll(TSX_TOKENS)) {
    if (m.index > last) out.push({ text: line.slice(last, m.index), tone: 'plain' })
    if (m[1]) out.push({ text: m[1], tone: 'comment' })
    else if (m[2]) out.push({ text: m[2], tone: 'string' })
    else if (m[3]) out.push({ text: m[3], tone: 'keyword' })
    else if (m[5]) out.push({ text: m[4]!, tone: 'punct' }, { text: m[5], tone: 'tag' })
    else if (m[6]) out.push({ text: m[6], tone: 'attr' })
    else if (m[7]) out.push({ text: m[7], tone: 'fn' })
    else if (m[8]) out.push({ text: m[8], tone: 'number' })
    else out.push({ text: m[0], tone: 'punct' })
    last = m.index + m[0].length
  }
  if (last < line.length) out.push({ text: line.slice(last), tone: 'plain' })
  return out
}

/** TSX or JSX for every code block on the site: picking one in any block switches them all. */
type Flavor = 'TSX' | 'JSX'
let flavor: Flavor = 'TSX'
const flavorListeners = new Set<() => void>()
const setFlavor = (f: Flavor) => { flavor = f; flavorListeners.forEach((l) => l()) }
const useFlavor = () => useSyncExternalStore((l) => { flavorListeners.add(l); return () => { flavorListeners.delete(l) } }, () => flavor, () => flavor)

/**
 * The JSX version of a short TSX example: type imports, type and interface declarations, type arguments, `as` casts
 * and annotations on function parameters are taken out. Written for the examples on this site, not as a general compiler.
 */
export function toJsx(code: string): string {
  return code
    .split('\n')
    .filter((l) => !/^\s*(import type |export type |type \w+(<[^>]*>)? = |interface \w+)/.test(l))
    .join('\n')
    .replace(/,\s*type \w+/g, '')
    .replace(/\{\s*type \w+,\s*/g, '{ ')
    .replace(/(\w)<[\w\s|'"[\],<>]*>\(/g, '$1(')
    .replace(/^(\s*(?:const|let)\s+\w+)\s*:\s*[^=]+?=/gm, '$1 =')
    .replace(/\s+as\s+(const|[A-Z][\w.]*(\[\])?)/g, '')
    .replace(/\}\s*:\s*(\{[^{}]*\}|[A-Z][\w.<>]*)\)/g, '})')
    .replace(/(function\s*\w*\s*|=\s*)\(([^()]*)\)(\s*:\s*[\w.<>[\]|]+(?:\s*\|\s*[\w.<>[\]]+)*)?(?=\s*(=>|\{))/g, (_m, head: string, params: string) =>
      `${head}(${params.replace(/(\w)\??\s*:\s*[\w.<>[\]| '"]+/g, '$1')})`)
    .replace(/\n{3,}/g, '\n\n')
    .trim()
}

/** Each language's own color, as a small mark beside its name. */
const FLAVOR_MARK: Record<Flavor, string> = { TSX: '#3178C6', JSX: '#F7DF1E' }
const FLAVOR_W = 54

/**
 * The TSX/JSX switch in a code block's header, on the dark console: a glassy track, a thumb that slides to the chosen
 * language with a short spring, and each language's color as a small square mark. Still under reduced motion.
 */
function FlavorSwitch() {
  const current = useFlavor()
  const reduced = useReducedMotion()
  const index = current === 'TSX' ? 0 : 1
  const x = useRef(new Animated.Value(index)).current
  useEffect(() => {
    if (reduced) x.setValue(index)
    else Animated.spring(x, { toValue: index, speed: 22, bounciness: 4, useNativeDriver: USE_NATIVE }).start()
  }, [index, reduced, x])
  return (
    <View accessibilityRole="radiogroup" accessibilityLabel="Code language"
      style={{ flexDirection: 'row', padding: 3, borderRadius: 999, backgroundColor: 'rgba(255, 255, 255, 0.04)',
        borderWidth: 1, borderColor: 'rgba(255, 255, 255, 0.08)', boxShadow: 'inset 0 1px 2px rgba(0, 0, 0, 0.35)' }}>
      <Animated.View pointerEvents="none" style={{ position: 'absolute', top: 3, left: 3, width: FLAVOR_W, height: 24, borderRadius: 999,
        backgroundColor: 'rgba(255, 255, 255, 0.12)', borderWidth: 1, borderColor: 'rgba(255, 255, 255, 0.14)',
        boxShadow: 'inset 0 1px 0 rgba(255, 255, 255, 0.12), 0 2px 6px rgba(0, 0, 0, 0.35)',
        transform: [{ translateX: x.interpolate({ inputRange: [0, 1], outputRange: [0, FLAVOR_W] }) }] }} />
      {(['TSX', 'JSX'] as const).map((f) => <FlavorOption key={f} flavor={f} on={f === current} />)}
    </View>
  )
}

function FlavorOption({ flavor: f, on }: { flavor: Flavor; on: boolean }) {
  const { colors } = useTheme()
  const [hover, setHover] = useState(false)
  const lit = on || hover
  return (
    <Pressable accessibilityRole="radio" accessibilityState={{ checked: on }} accessibilityLabel={f === 'TSX' ? 'TypeScript' : 'JavaScript'}
      onPress={() => setFlavor(f)} onHoverIn={() => setHover(true)} onHoverOut={() => setHover(false)}
      style={{ width: FLAVOR_W, height: 24, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 6 }}>
      <View style={{ width: 7, height: 7, borderRadius: 2, backgroundColor: FLAVOR_MARK[f], opacity: on ? 1 : hover ? 0.7 : 0.35 }} />
      <Text size="xs" mono weight={on ? 'semibold' : 'medium'} style={{ color: lit ? colors.onConsole : colors.onConsoleMuted, opacity: lit ? 1 : 0.75 }}>{f}</Text>
    </Pressable>
  )
}

const NO_SELECT = Platform.OS === 'web' ? ({ userSelect: 'none' } as const) : {}
/** A thin scrollbar that suits the dark console, on web. */
const CONSOLE_SCROLLBAR = Platform.OS === 'web' ? ({ scrollbarWidth: 'thin', scrollbarColor: 'rgba(255, 255, 255, 0.22) transparent' } as object) : {}

/** Turns line wrapping on and off in a code block, on the dark console. */
function WrapButton({ on, onPress }: { on: boolean; onPress: () => void }) {
  const { colors } = useTheme()
  return (
    <Pressable accessibilityRole="button" accessibilityLabel={on ? 'Do not wrap lines' : 'Wrap lines'} accessibilityState={{ selected: on }}
      onPress={onPress} hitSlop={6}
      style={({ pressed, hovered }: { pressed: boolean; hovered?: boolean }) => ({
        width: 30, height: 30, borderRadius: radius.control, alignItems: 'center', justifyContent: 'center',
        backgroundColor: pressed ? 'rgba(255, 255, 255, 0.14)' : on ? 'rgba(255, 255, 255, 0.12)' : hovered ? 'rgba(255, 255, 255, 0.08)' : 'transparent',
      })}>
      <WrapText size={14} color={on ? colors.onConsole : colors.onConsoleMuted} />
    </Pressable>
  )
}

/**
 * Code on the dark console block, which stays dark in both themes: a header with the language (and file),
 * a copy button, colored code, and line numbers that are left out when the code is selected or copied.
 * A one-line shell command shows a $ prompt instead of a number. Lines wider than the block scroll sideways;
 * then a wrap button in the header wraps them inside the block instead.
 */
export function CodeBlock({ code, lang = 'TSX', file }: { code: string; lang?: string; file?: string }) {
  const { colors } = useTheme()
  const current = useFlavor()
  const [wrap, setWrap] = useState(false)
  const [viewW, setViewW] = useState(0)
  const [contentW, setContentW] = useState(0)
  const tsx = lang === 'TSX'
  const jsx = tsx && current === 'JSX'
  const text = jsx ? toJsx(code.trim()) : code.trim()
  const shownFile = jsx && file ? file.replace(/\.tsx$/, '.jsx').replace(/\.ts$/, '.js') : file
  const lines = text.split('\n')
  const shell = lang === 'Shell'
  const output = lang === 'Output'
  const overflows = viewW > 0 && contentW > viewW + 1
  const body = (
    <View style={wrap ? { paddingVertical: 14, paddingRight: 16 } : undefined}>
      {lines.map((l, i) => (
        <View key={i} style={{ flexDirection: 'row' }}>
          <Text size="sm" mono selectable={false} style={[{ width: 44, paddingRight: 16, textAlign: 'right', lineHeight: 22, color: colors.onConsoleMuted, opacity: 0.35 }, NO_SELECT]}>
            {output || (shell && l.startsWith('#')) ? ' ' : shell ? (l ? '$' : ' ') : i + 1}
          </Text>
          <Text size="sm" mono style={[{ lineHeight: 22, color: SYNTAX.plain }, wrap && { flex: 1, minWidth: 0 }]}>
            {l ? highlight(l, lang).map((t, j) => <Text key={j} size="sm" mono style={{ lineHeight: 22, color: SYNTAX[t.tone] }}>{t.text}</Text>) : ' '}
          </Text>
        </View>
      ))}
    </View>
  )
  return (
    <View style={{ backgroundColor: colors.console, borderRadius: radius.float, overflow: 'hidden', borderWidth: 1, borderColor: 'rgba(255, 255, 255, 0.06)' }}>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8, paddingLeft: 14, paddingRight: 6, height: 40, borderBottomWidth: 1, borderBottomColor: 'rgba(255, 255, 255, 0.07)' }}>
        {/* The file first; the language (a TSX/JSX switch for TypeScript) at the right, beside Wrap and Copy. */}
        {shownFile
          ? <Text size="xs" mono style={{ color: colors.onConsole, flex: 1 }} truncate>{shownFile}</Text>
          : tsx ? <View style={{ flex: 1 }} /> : <Text size="xs" mono style={{ color: colors.onConsoleMuted, opacity: 0.7, flex: 1 }}>{lang}</Text>}
        {tsx && <FlavorSwitch />}
        {(overflows || wrap) && <WrapButton on={wrap} onPress={() => setWrap(!wrap)} />}
        {!output && <CopyButton text={shell ? lines.filter((l) => l && !l.startsWith('#')).join('\n') : text} label={shownFile ? `Copy ${shownFile}` : 'Copy code'} onDark />}
      </View>
      {wrap ? body : (
        <ScrollView horizontal showsHorizontalScrollIndicator={overflows} style={CONSOLE_SCROLLBAR}
          onLayout={(e) => setViewW(e.nativeEvent.layout.width)} onContentSizeChange={(w) => setContentW(w)}
          contentContainerStyle={{ paddingVertical: 14, paddingRight: 16 }}>
          {body}
        </ScrollView>
      )}
    </View>
  )
}

/**
 * A live demo with Show code under it. With a `screen` the demo runs in an app screen (a phone on wide windows, see
 * DevicePreview) on a stage, with what to try under it; with `stage` the children stand centered on the same stage.
 * With no demo, the code shows open on its own.
 */
export function Example({ title, note, code, lang, file, screen, stage, tryHint, children }: {
  title?: string; note?: string; code?: string; lang?: string; file?: string
  screen?: ScreenDef; stage?: boolean; tryHint?: string; children?: ReactNode
}) {
  const { colors } = useTheme()
  const framed = useDeviceFrame()
  const [open, setOpen] = useState(false)
  if (children === undefined && code) {
    return (
      <View>
        {title && <SectionTitle title={title} note={note} />}
        <CodeBlock code={code} lang={lang} file={file} />
      </View>
    )
  }
  const staged = screen !== undefined || stage
  return (
    <View>
      {title && <SectionTitle title={title} note={note} />}
      <View style={{ borderRadius: radius.float, overflow: 'hidden', borderWidth: 1, borderColor: colors.lineSoft, backgroundColor: colors.surface }}>
        {staged ? (
          <View style={{ backgroundColor: colors.panel, paddingVertical: framed ? 32 : 12, paddingHorizontal: framed ? 24 : 12, alignItems: framed ? 'center' : 'stretch', gap: 16 }}>
            {screen ? <DevicePreview screen={screen}>{children}</DevicePreview> : children}
            {tryHint && (
              <Stack direction="row" gap={1.5} align="center" style={{ alignSelf: 'center' }}>
                <Hand size={13} color={colors.subtle} />
                <Text size="xs" tone="muted">{tryHint}</Text>
              </Stack>
            )}
          </View>
        ) : (
          <View style={{ padding: 24, backgroundColor: colors.panel }}>{children}</View>
        )}
        {code && (
          <>
            <View style={{ flexDirection: 'row', justifyContent: 'flex-end', paddingHorizontal: 12, paddingVertical: 8, borderTopWidth: 1, borderTopColor: colors.lineSoft, backgroundColor: colors.surface }}>
              <Pressable accessibilityRole="button" accessibilityState={{ expanded: open }} onPress={() => setOpen(!open)} hitSlop={8} style={({ pressed }) => ({ flexDirection: 'row', alignItems: 'center', gap: 6, paddingHorizontal: 10, height: 32, borderRadius: radius.item, backgroundColor: pressed ? colors.hover : 'transparent' })}>
                <Code2 size={14} color={colors.ink2} />
                <Text size="sm" weight="medium" tone="ink-2">{open ? 'Hide code' : 'Show code'}</Text>
              </Pressable>
            </View>
            {open && <View style={{ padding: 12, paddingTop: 0, backgroundColor: colors.surface }}><CodeBlock code={code} /></View>}
          </>
        )}
      </View>
    </View>
  )
}

/** One prop of a component, for a Props table. */
export interface PropDef { name: string; type: string; default?: string; description: string; required?: boolean }

/**
 * A component's props: name, type, default and what it does. Three columns on a wide page; on a narrow one each prop
 * is a small block, name and default on top, type and description under them.
 */
export function PropsTable({ component, props }: { component?: string; props: PropDef[] }) {
  const { colors } = useTheme()
  const wide = useWindowDimensions().width >= 900
  return (
    <View style={{ gap: 8 }}>
      {component && <Text size="sm" weight="semibold" mono>{component}</Text>}
      <View style={{ borderRadius: radius.float, borderWidth: 1, borderColor: colors.lineSoft, backgroundColor: colors.surface, overflow: 'hidden' }}>
        {wide && (
          <View style={{ flexDirection: 'row', paddingHorizontal: 16, paddingVertical: 10, backgroundColor: colors.panel, borderBottomWidth: 1, borderBottomColor: colors.lineSoft }}>
            <Text size="xs" weight="medium" tone="subtle" style={{ width: 150 }}>Prop</Text>
            <Text size="xs" weight="medium" tone="subtle" style={{ width: 200 }}>Type</Text>
            <Text size="xs" weight="medium" tone="subtle" style={{ flex: 1 }}>Description</Text>
          </View>
        )}
        {props.map((p, i) => (
          <View key={p.name} style={{ flexDirection: wide ? 'row' : 'column', gap: wide ? 0 : 6, paddingHorizontal: 16, paddingVertical: 12, borderTopWidth: i ? 1 : 0, borderTopColor: colors.lineSoft }}>
            <View style={{ width: wide ? 150 : undefined, flexDirection: 'row', alignItems: 'center', gap: 6, flexWrap: 'wrap' }}>
              <Text size="sm" mono weight="semibold">{p.name}</Text>
              {p.required && <Text size="xs" style={{ color: colors.bad }}>required</Text>}
            </View>
            <View style={{ width: wide ? 200 : undefined, paddingRight: wide ? 12 : 0 }}>
              <Text size="xs" mono style={{ color: colors.accentInk }}>{p.type}</Text>
            </View>
            <View style={{ flex: wide ? 1 : undefined, gap: 4 }}>
              <Text size="sm" tone="ink-2">{p.description}</Text>
              {p.default !== undefined && (
                <Stack direction="row" gap={1.5} align="center">
                  <Text size="xs" tone="subtle">Default</Text>
                  <View style={{ paddingHorizontal: 6, height: 20, justifyContent: 'center', borderRadius: radius.chip, backgroundColor: colors.panel }}>
                    <Text size="xs" mono tone="ink-2">{p.default}</Text>
                  </View>
                </Stack>
              )}
            </View>
          </View>
        ))}
      </View>
    </View>
  )
}

/** A bullet list of guidance. */
export function Bullets({ items }: { items: string[] }) {
  const { colors } = useTheme()
  return (
    <Stack gap={2.5}>
      {items.map((t) => (
        <Stack key={t} direction="row" gap={2.5} align="flex-start">
          <View style={{ width: 5, height: 5, borderRadius: 3, backgroundColor: colors.ink, marginTop: 8 }} />
          <Text style={{ flex: 1 }}>{t}</Text>
        </Stack>
      ))}
    </Stack>
  )
}

/** A row of a label in mono on the left and a demo on the right, as in the size tables of the site. */
export function Row({ label, children }: { label: string; children: ReactNode }) {
  return (
    <Stack direction="row" align="center" gap={3} wrap>
      <Text size="xs" tone="muted" mono style={{ width: 96 }}>{label}</Text>
      <Stack direction="row" gap={2} align="center" wrap style={{ flex: 1 }}>{children}</Stack>
    </Stack>
  )
}

/** A dot that pulses softly, for something live. Still under reduced motion. */
function LiveDot({ color }: { color: string }) {
  const reduced = useReducedMotion()
  const pulse = useRef(new Animated.Value(0)).current
  useEffect(() => {
    if (reduced) return
    const loop = Animated.loop(Animated.timing(pulse, { toValue: 1, duration: 1600, easing: MOTION.easing, useNativeDriver: USE_NATIVE }))
    loop.start()
    return () => loop.stop()
  }, [pulse, reduced])
  return (
    <View style={{ width: 8, height: 8, alignItems: 'center', justifyContent: 'center' }}>
      {!reduced && (
        <Animated.View style={{ position: 'absolute', width: 8, height: 8, borderRadius: 4, backgroundColor: color,
          opacity: pulse.interpolate({ inputRange: [0, 1], outputRange: [0.5, 0] }),
          transform: [{ scale: pulse.interpolate({ inputRange: [0, 1], outputRange: [1, 2.6] }) }] }} />
      )}
      <View style={{ width: 6, height: 6, borderRadius: 3, backgroundColor: color }} />
    </View>
  )
}

/**
 * The label over a section's heading: a tinted tag (an icon, or a pulsing dot when `live`), the words, and an
 * optional detail in code type after a hairline. The detail is left out on phone-width windows, to keep one line.
 */
export function Eyebrow({ tag, icon: Icon, live, children, short, meta }: {
  tag: string; icon?: ComponentType<LucideProps>; live?: boolean; children: ReactNode; /** Shorter words for phone-width windows. */ short?: string; meta?: string
}) {
  const { colors, scheme } = useTheme()
  const tint = live ? colors.ok : colors.accent
  const ink = live ? colors.ok : colors.accentInk
  const narrow = useWindowDimensions().width < 480
  const showMeta = meta !== undefined && !narrow
  return (
    <View style={{ alignSelf: 'flex-start', flexDirection: 'row', alignItems: 'center', gap: 10, padding: 3, paddingRight: 12, borderRadius: 999,
      borderWidth: 1, borderColor: colors.line, backgroundColor: colors.surface,
      boxShadow: `inset 0 1px 0 ${alpha('#FFFFFF', scheme === 'dark' ? 0.06 : 0.9)}, 0 1px 2px rgba(16, 16, 24, 0.06)` }}>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6, height: 24, paddingHorizontal: 9, borderRadius: 999,
        backgroundColor: alpha(tint, scheme === 'dark' ? 0.2 : 0.1) }}>
        {live ? <LiveDot color={tint} /> : Icon ? <Icon size={12} color={ink} strokeWidth={2.25} /> : null}
        <Text size="xs" weight="semibold" style={{ color: ink }}>{tag}</Text>
      </View>
      <Text size="xs" weight="medium" tone="ink-2" numberOfLines={1}>{narrow && short ? short : children}</Text>
      {showMeta && (
        <>
          <View style={{ width: 1, height: 12, backgroundColor: colors.line }} />
          <Text size="xs" mono tone="subtle">{meta}</Text>
        </>
      )}
    </View>
  )
}
