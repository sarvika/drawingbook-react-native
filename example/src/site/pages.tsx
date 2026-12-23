import type { ComponentType, ReactNode } from 'react'
import { View } from 'react-native'
import {
  BookOpen, Boxes, Compass, Component, LayoutGrid, Layers, ListChecks, MessageSquare, MousePointerClick, Palette, PanelBottom,
  RectangleHorizontal, SlidersHorizontal, Square, SquareCheck, Tag, Terminal, TextCursorInput, ToggleRight, Type, Loader, Inbox, Sun,
  CalendarDays, CalendarRange, CalendarClock, Clock3, ClipboardList, CircleUser, Image as ImageIcon, Shapes, ChartNoAxesGantt, Megaphone, ShieldQuestion, Gauge, ListPlus, Tags, TextSearch, MessageCircle, MessagesSquare, SendHorizontal, Keyboard as KeyboardIcon, List as ListIcon, Settings, Smartphone, GalleryHorizontal, SwatchBook, ArrowRightLeft, Rows3, Plug, Hand, BellRing, Send,
  type LucideProps,
} from 'lucide-react-native'
import { Button, Segmented, Stack, Surface, Text, radius, tokensVersion, useTheme, type ThemeMode } from '@sarvika/drawingbook-react-native'
import { Row } from './parts'
import { SETUP_PAGES } from './setup'
import { BlurPreview, NotificationScreen, OnboardingScreen, SwipePreview, SwiperScreen, TransitionsTable } from './integrationScreens'
import { CalendarScreen, DateFieldScreen, RangeCalendarScreen, TimeFieldScreen } from './dateScreens'
import { AvatarScreen, ConfirmScreen, OpacitySwatches, IconScreen, ImageScreen, NoticeScreen, ProgressScreen } from './displayScreens'
import { AutocompleteScreen, ChipScreen, MultiSelectScreen, ServerAutocompleteScreen, SliderScreen } from './inputScreens'
import { BubbleStatesScreen, ComposerScreen, ConversationScreen, GroupConversationScreen, ReceiveButton } from './chatScreens'
import { CommentScreen, PeopleListScreen, ProfileFormScreen, ScheduleScreen, SettingsScreen } from './layoutScreens'
import type { ScreenDef } from './device'
import {
  BadgeScreen, ButtonSizesScreen, ButtonStatesFooter, ButtonStatesScreen, ButtonVariantsScreen, CardScreen, CheckboxScreen, EmptyCompactScreen,
  EmptyScreen, FormScreen, FullWidthScreen, LightAndDark, LoadingScreen, ModalScreen, SegmentedScreen, SelectScreen, SheetScreen, StackScreen,
  SwitchScreen, ToastScreen,
} from './screens'

export interface ExampleDef {
  title: string
  note?: string
  code?: string
  /** The code block's language label and file name, for a section that is only code. */
  lang?: 'Shell' | 'TSX' | 'Output' | 'JSON' | 'XML'
  file?: string
  /** The live demo. Leave it out for a section that is only code: the code then shows open. */
  render?: ComponentType
  /** Runs the demo in an app screen: a phone on tablet and desktop windows. */
  screen?: ScreenDef
  /** Stands the demo centered on the preview stage, without a screen of its own (it draws its own phones). */
  stage?: boolean
  /** What to try in the demo, under the preview. */
  tryHint?: string
}

export interface PageDef {
  id: string
  group: string
  sub?: string
  title: string
  description: string
  icon: ComponentType<LucideProps>
  file?: string
  /** What to import from the package for this page, shown first as "Import". */
  imports?: string[]
  /** The import path after the package name, for a page about a subpath such as /blur. */
  subpath?: string
  examples: ExampleDef[]
  whenToUse?: string[]
  dont?: string[]
}

export const GROUPS = ['Getting started', 'Setup', 'Foundations', 'Components', 'Integrations'] as const


function Swatches({ names }: { names: readonly string[] }) {
  const { colors } = useTheme()
  return (
    <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 12 }}>
      {names.map((s) => (
        <Stack key={s} gap={1.5} style={{ width: 104 }}>
          <View style={{ height: 48, borderRadius: radius.control, backgroundColor: (colors as Record<string, string>)[s], boxShadow: `0 0 0 1px ${colors.line}` }} />
          <Text size="xs" weight="medium">{s}</Text>
        </Stack>
      ))}
    </View>
  )
}

function ThemeDemo() {
  const { mode, setMode, scheme } = useTheme()
  return (
    <Stack gap={3}>
      <Segmented<ThemeMode> label="Theme" value={mode} onChange={setMode}
        options={[{ value: 'system', label: 'System' }, { value: 'light', label: 'Light' }, { value: 'dark', label: 'Dark' }]} />
      <Text size="sm" tone="muted">Showing the <Text weight="medium" tone="ink">{scheme}</Text> theme.</Text>
    </Stack>
  )
}









const wrap = (children: ReactNode) => <Stack direction="row" gap={2} wrap align="center">{children}</Stack>

export const PAGES: PageDef[] = [
  {
    id: 'about', group: 'Getting started', title: 'About', icon: BookOpen,
    description: 'What Drawing Book for React Native is, how to install it and how to set up the theme.',
    examples: [
      { title: 'Install', note: `Needs React Native 0.79 or later and React 19. Tokens come from @sarvika/drawingbook ${tokensVersion}. To create a new app or set up navigation and gestures too, use the command line (Setup).`, lang: 'Shell',
        code: 'npm install @sarvika/drawingbook-react-native\n\n# Or let the CLI install and set up everything\nnpx @sarvika/drawingbook-react-native init my-app' },
      { title: 'Set up', note: 'Wrap the app once. ThemeProvider follows the system theme unless you set a mode. Fonts are optional: without them the system font is used.',
        lang: 'TSX', file: 'App.tsx',
        code: `import { ThemeProvider, Toaster, geistFonts } from '@sarvika/drawingbook-react-native'

export default function App() {
  return (
    <ThemeProvider fonts={geistFonts}>
      <Screens />
      <Toaster />
    </ThemeProvider>
  )
}` },
    ],
    whenToUse: [
      'Native screens in iOS and Android apps built with React Native or Expo.',
      'The same color names, type scale and corners as the web package, generated from its tokens.',
      'Components built on View, Pressable and TextInput, with touch targets of at least 44 px.',
    ],
  },
  {
    id: 'using-site', group: 'Getting started', title: 'Using this site', icon: Compass,
    description: 'How to find a page, move between pages and read a component page. Everything here works on a phone too.',
    examples: [
      {
        title: 'Find a page', note: 'Search sits in the middle of the header. On a phone, tap the search button.',
        render: () => (
          <Stack gap={3}>
            <Row label="Ctrl K or /"><Text size="sm">Puts the cursor in the search (⌘K on a Mac).</Text></Row>
            <Row label="↑ ↓"><Text size="sm">Move through the matches.</Text></Row>
            <Row label="Enter"><Text size="sm">Opens the highlighted page.</Text></Row>
            <Row label="Esc"><Text size="sm">Closes the search.</Text></Row>
          </Stack>
        ),
      },
      {
        title: 'Move around',
        render: () => (
          <Stack gap={3}>
            <Row label="Sidebar"><Text size="sm">Sections and groups fold. Tap a name with an arrow to open or close it.</Text></Row>
            <Row label="Open page"><Text size="sm">Its name turns purple, with a line at the edge of the sidebar.</Text></Row>
            <Row label="Prev, Next"><Text size="sm">The links at the end of each page follow the order of the sidebar.</Text></Row>
            <Row label="Phone"><Text size="sm">The menu button opens the list as a drawer. Android's back button goes to the previous page.</Text></Row>
          </Stack>
        ),
      },
      {
        title: 'Read a component page',
        render: () => (
          <Stack gap={3}>
            <Row label="Title"><Text size="sm">Where the component sits, its name and its state.</Text></Row>
            <Row label="Source"><Text size="sm">The file of the component in this repository.</Text></Row>
            <Row label="Import"><Text size="sm">What to import from the package, ready to copy.</Text></Row>
            <Row label="Examples"><Text size="sm">Each one runs in an app screen: a phone on a tablet or a computer, the full width on a phone. Tap it as you would the app. Show code gives the code, in TSX or JSX.</Text></Row>
            <Row label="Props"><Text size="sm">Every prop, its type, its default and what it does.</Text></Row>
            <Row label="When to use"><Text size="sm">Guidance at the end of the page.</Text></Row>
          </Stack>
        ),
      },
      {
        title: 'Light and dark', note: 'The switch in the header changes the theme too. System follows the phone.',
        render: ThemeDemo,
      },
    ],
  },
  ...SETUP_PAGES,
  {
    id: 'color', group: 'Foundations', title: 'Color', icon: Palette, file: 'src/theme/tokens.generated.ts', imports: ['useTheme'],
    description: 'Colors are named by their job, not their hue. The same names as on the web, in light and dark.',
    examples: [
      { title: 'Surfaces and text', render: () => <Swatches names={['canvas', 'surface', 'panel', 'ink', 'ink2', 'muted', 'subtle', 'line']} />,
        code: `const { colors } = useTheme()
<View style={{ backgroundColor: colors.surface, borderColor: colors.line }} />` },
      { title: 'Accent and status', render: () => <Swatches names={['primary', 'accent', 'accentSoft', 'ok', 'okSoft', 'warn', 'warnSoft', 'bad', 'badSoft']} /> },
    ],
    whenToUse: ['Use colors from useTheme(), never a hex value in a component.', 'Status colors carry meaning: green is done, amber needs attention, red is wrong.'],
  },
  {
    id: 'typography', group: 'Foundations', title: 'Typography', icon: Type, file: 'src/components/Text.tsx', imports: ['Text', 'Heading'],
    description: 'Geist and Geist Mono on an eight-step scale. Nothing smaller than 12 px.',
    examples: [
      { title: 'Scale', render: () => (
        <Stack gap={3}>
          <Row label="display"><Text size="display" weight="semibold" tabular>8.0<Text size="lg" tone="subtle"> h</Text></Text></Row>
          <Row label="2xl · 24"><Text size="2xl" weight="semibold">Screen title</Text></Row>
          <Row label="lg · 16"><Text size="lg" weight="medium">Section title</Text></Row>
          <Row label="base · 14"><Text>Body text. <Text tone="accent" weight="medium">A link</Text> keeps the size.</Text></Row>
          <Row label="sm · 13"><Text size="sm" tone="subtle">Hints and table cells</Text></Row>
          <Row label="xs · 12"><Text size="xs" tone="muted" mono>CHRONOS-142</Text></Row>
        </Stack>
      ), code: `<Heading level={1}>Timesheet</Heading>
<Text size="sm" tone="muted">Due Friday</Text>
<Text mono tabular>8.0</Text>` },
    ],
    whenToUse: ['Heading for screen and section titles: screen readers announce it as a header.', 'tabular for numbers that line up in columns.'],
  },
  {
    id: 'shape', group: 'Foundations', title: 'Shape and elevation', icon: Square, file: 'src/components/Surface.tsx', imports: ['Surface', 'radius', 'shadows'],
    description: 'Five corners and three shadows. Cards float on the canvas; dialogs float above everything.',
    examples: [
      { title: 'Corners', render: () => wrap((['chip', 'control', 'item', 'float', 'pill'] as const).map((r) => (
        <Stack key={r} gap={1.5} align="center">
          <Surface elevation="card" radius={r} style={{ width: 72, height: 48 }} />
          <Text size="xs" tone="muted" mono>{r}</Text>
        </Stack>
      ))), code: `<Surface elevation="card" radius="float" padding={5}>…</Surface>` },
      { title: 'Elevation', render: () => wrap((['card', 'menu', 'dialog'] as const).map((e) => (
        <Surface key={e} elevation={e} padding={4} style={{ width: 120 }}><Text size="sm" weight="medium">{e}</Text></Surface>
      ))) },
      { title: 'Opacity', note: 'Named steps for the few places where a whole element fades. Colors themselves come from the tokens.',
        render: OpacitySwatches,
        code: `import { opacity } from '@sarvika/drawingbook-react-native'

<View style={{ opacity: disabled ? opacity.disabled : 1 }} />` },
    ],
  },
  {
    id: 'themes', group: 'Foundations', title: 'Themes', icon: Sun, file: 'src/theme/ThemeProvider.tsx', imports: ['ThemeProvider', 'useTheme'],
    description: 'Light, dark or the system setting. Every color switches; components need no changes.',
    examples: [
      { title: 'Light and dark', note: 'The same screen in both themes. Every color comes from the theme, so components need no changes.', render: LightAndDark, stage: true,
        code: `<ThemeProvider mode="dark">
  <App />
</ThemeProvider>` },
      { title: 'Switch the theme', render: ThemeDemo, screen: { title: 'Appearance', back: 'Settings', height: 220, ownTheme: true }, tryHint: 'Pick Light or Dark: only this phone changes. The switch at the top changes the site.',
        code: `const { mode, setMode } = useTheme()
setMode('dark') // 'light' | 'dark' | 'system'` },
    ],
  },
  {
    id: 'button', group: 'Components', sub: 'Actions', title: 'Button', icon: MousePointerClick, file: 'src/components/Button.tsx', imports: ['Button', 'IconButton'],
    description: 'Starts an action. One primary button per screen; the rest are secondary or ghost.',
    examples: [
      { title: 'Variants', render: ButtonVariantsScreen, screen: { title: 'Review entry', back: 'Entries', height: 540 },
        tryHint: 'Top to bottom: primary, accent, secondary, ghost, danger and danger-solid.', code: `<Button variant="primary" onPress={save}>Save</Button>
<Button variant="ghost" onPress={cancel}>Cancel</Button>` },
      { title: 'Sizes', note: '32, 40 and 48 px. Small buttons get a larger touch area.', render: ButtonSizesScreen, screen: { title: 'Timer', back: 'Home', height: 330 },
        tryHint: 'Small in a row, medium for side actions, large for the main action.', code: `<Button size="sm">Small</Button>` },
      { title: 'States', render: ButtonStatesScreen, screen: { title: 'Edit entry', back: 'Entries', background: 'surface', height: 400, footer: ButtonStatesFooter },
        tryHint: 'Tap Save: a spinner, then a toast. Submit stays disabled.',
        code: `<Button variant="primary" loading={saving}>Save</Button>
<Button disabled>Disabled</Button>` },
      { title: 'Full width', render: FullWidthScreen, screen: { title: 'Entries', tab: 'Entries', height: 400, footer: <Button variant="primary" size="lg" block>Add entry</Button> },
        tryHint: 'The main action, pinned above the tab bar.', code: `<Button variant="primary" size="lg" block>Add entry</Button>` },
    ],
    whenToUse: ['A primary button for the main action of a screen.', 'danger-solid only to confirm a destructive action in a dialog.', 'IconButton with a label when there is no room for text.'],
  },
  {
    id: 'input', group: 'Components', sub: 'Form inputs', title: 'Text input', icon: TextCursorInput, file: 'src/components/Field.tsx', imports: ['Field', 'Input'],
    description: 'Field gives an input its label, hint and error. Input is the text box itself.',
    examples: [{ title: 'With a label and an error', render: FormScreen, screen: { title: 'New entry', back: 'Entries', background: 'surface', height: 440 },
      tryHint: 'Tap Add entry with the first field empty to see the error.', code: `<Field label="What did you work on?" error={error}>
  <Input value={name} onChangeText={setName} invalid={!!error} />
</Field>` }],
    whenToUse: ['Always a visible label; a placeholder is an example, not a label.', 'Say how to fix an error, not only that it is wrong.'],
  },
  {
    id: 'select', group: 'Components', sub: 'Form inputs', title: 'Select', icon: ListChecks, file: 'src/components/Select.tsx', imports: ['Select'],
    description: 'Chooses one option from a list in a bottom sheet. Long lists get a search box.',
    examples: [{ title: 'Choose a city', render: SelectScreen, screen: { title: 'Profile', back: 'Settings', background: 'surface', height: 540 },
      tryHint: 'Tap Choose a city: the list opens in a sheet, with search.', code: `<Select label="City" options={cities} value={city} onChange={setCity} />` }],
    whenToUse: ['More than four options. For two to four, use a segmented switch.'],
  },
  {
    id: 'multi-select', group: 'Components', sub: 'Form inputs', title: 'Multi-select', icon: ListPlus, file: 'src/components/Select.tsx', imports: ['MultiSelect'],
    description: 'Chooses any number of options from a list: the same field and sheet as Select, with a checkbox on each option and the chosen ones as chips under the field.',
    examples: [
      { title: 'Members and labels', render: MultiSelectScreen, screen: { title: 'New project', back: 'Projects', background: 'surface', height: 600 },
        tryHint: 'Open Members and tick a few: each tap applies at once. Remove one with the × on its chip. Labels stop at three.',
        code: `const [members, setMembers] = useState<string[]>([])

<Field label="Members">
  <MultiSelect label="Members" options={people} value={members} onChange={setMembers} />
</Field>
<MultiSelect label="Labels" options={labels} value={tags} onChange={setTags} max={3} />` },
    ],
    whenToUse: ['Several values from a known list: people, labels, categories.', 'For a short list that should stay visible, use checkboxes or filter chips instead.'],
    dont: ['Use it for one value: use Select.'],
  },
  {
    id: 'autocomplete', group: 'Components', sub: 'Form inputs', title: 'Autocomplete', icon: TextSearch, file: 'src/components/Autocomplete.tsx', imports: ['Autocomplete'],
    description: 'A text field that suggests as you type, from a list you have or from a server. The keyboard stays up while you choose.',
    examples: [
      { title: 'From a list', render: AutocompleteScreen, screen: { title: 'Checkout', back: 'Cart', background: 'surface', height: 520 },
        tryHint: 'Type “ja” or “maha”. Matching ignores case and accents, and puts names that start with your text first. On a keyboard: arrows, Enter, Escape.',
        code: `<Autocomplete
  label="Delivery city"
  value={text}
  onChangeText={setText}
  suggestions={cities}
  onSelect={(c) => setText(c)}
/>` },
      { title: 'From a server', note: 'With filter={false} the suggestions are shown as given. Wait for a pause in typing before asking, and ignore answers to older text.',
        render: ServerAutocompleteScreen, screen: { title: 'Task', back: 'Board', background: 'surface', height: 520 },
        tryHint: 'Type a name: a spinner shows while the pretend server answers. Choosing adds a chip.',
        code: `const [text, setText] = useState('')
const { results, loading } = useSearch(text)   // debounced fetch

<Autocomplete
  label="Assign to"
  value={text}
  onChangeText={setText}
  suggestions={results}
  filter={false}
  loading={loading}
  getLabel={(p) => p.name}
  onSelect={(p) => { assign(p); setText('') }}
/>` },
    ],
    whenToUse: ['Long or open-ended lists where typing is faster than scrolling: places, people, products.', 'When free text is allowed too; onSubmitEditing gets the typed text.'],
    dont: ['Use it for a short fixed list: use Select, which also shows every option.'],
  },
  {
    id: 'slider', group: 'Components', sub: 'Form inputs', title: 'Slider', icon: Gauge, file: 'src/components/Slider.tsx', imports: ['Slider', 'RangeSlider'],
    description: 'Picks a number, or a span with RangeSlider, by dragging along a track. Screen readers adjust it by swiping; on the web, the arrow keys move it.',
    examples: [
      { title: 'Value, steps and a range', render: SliderScreen, screen: { title: 'Preferences', back: 'Settings', background: 'surface', height: 560 },
        tryHint: 'Drag a thumb, or press anywhere on a track to jump. Click a thumb and use the arrow, Page or Home/End keys.',
        code: `<Slider label="Volume" value={volume} onChange={setVolume} formatValue={(v) => \`\${v}%\`} />

<Slider label="Search radius" value={km} min={5} max={50} step={5}
  onChange={setKm} onChangeEnd={save} />

<RangeSlider label="price" value={price} min={0} max={10000} step={500}
  minGap={1000} onChange={setPrice} formatValue={formatMoney} />` },
      {
        title: 'Platforms',
        render: () => (
          <Stack gap={3}>
            <Row label="Touch"><Text size="sm">The whole 44-point-tall track takes the touch and moves the nearest thumb. Horizontal drags keep the page from scrolling.</Text></Row>
            <Row label="Readers"><Text size="sm">Each thumb is an adjustable element (VoiceOver, TalkBack) or a slider (web), with its value spoken through formatValue.</Text></Row>
            <Row label="Web"><Text size="sm">Arrow keys move one step, Page Up/Down ten, Home/End to the ends.</Text></Row>
          </Stack>
        ),
      },
    ],
    whenToUse: ['A value where the rough position matters more than the exact number: volume, distance, a price filter.', 'Show the value next to the label, since a thumb alone does not say it.'],
    dont: ['Use it for exact numbers such as an amount on an invoice: use a text input.'],
  },
  {
    id: 'calendar', group: 'Components', sub: 'Date and time', title: 'Calendar', icon: CalendarDays, file: 'src/components/Calendar.tsx', imports: ['Calendar', 'RangeCalendar'],
    description: 'A month of days in the page, to pick one day or a stretch of days. Monday first by default, weekends softer, today ringed; the month name opens a year of months.',
    examples: [
      { title: 'Book a day', render: CalendarScreen, screen: { title: 'Book a visit', back: 'Clinic', height: 600 },
        tryHint: 'Weekends and two holidays are off, and so is anything past 90 days. Tap the month name to jump to another month.',
        code: `<Calendar
  value={day}                 // yyyy-MM-dd
  onChange={setDay}
  min={today()}
  max={addDays(today(), 90)}
  isDisabled={(d) => weekday(d) === 0 || weekday(d) === 6}
/>` },
      { title: 'A stretch of days', render: RangeCalendarScreen, screen: { title: 'Stay', back: 'Hotel', height: 560 },
        tryHint: 'Tap the first day, then the last. A third tap starts again.',
        code: `<RangeCalendar from={from} to={to} onChange={(a, b) => { setFrom(a); setTo(b) }} min={today()} />` },
      {
        title: 'Platforms',
        render: () => (
          <Stack gap={3}>
            <Row label="Values"><Text size="sm">Days are yyyy-MM-dd strings, as on the web package and in {'<input type="date">'}. They are counted in UTC inside, so a day never shifts with the time zone or a clock change.</Text></Row>
            <Row label="Names"><Text size="sm">Month and weekday names come from Intl in the locale you pass, or the device’s. Hermes has Intl from React Native 0.70; without it, names fall back to English.</Text></Row>
            <Row label="Readers"><Text size="sm">Each day reads as its full date, with “today” and its selected or unavailable state.</Text></Row>
          </Stack>
        ),
      },
    ],
    whenToUse: ['A booking or planning screen where the month itself is the content.', 'For a date in a form, use the date field, which opens this in a sheet.'],
  },
  {
    id: 'date-input', group: 'Components', sub: 'Date and time', title: 'Date field', icon: CalendarRange, file: 'src/components/DateInput.tsx', imports: ['DateInput', 'DateRangeField'],
    description: 'A date in a form: the field shows the day, and a press opens the calendar in a bottom sheet. DateRangeField does the same for a start and an end, and changes only on Apply.',
    examples: [
      { title: 'Invoice dates', render: DateFieldScreen, screen: { title: 'New invoice', back: 'Invoices', background: 'surface', height: 560 },
        tryHint: 'Pick an issue date: the due date cannot go before it. The billing period has quick choices over the calendar.',
        code: `<DateInput label="Due" value={due} onChange={setDue} min={issued} />

<DateRangeField
  label="Billing period"
  from={from}
  to={to}
  onChange={(a, b) => { setFrom(a); setTo(b) }}
  presets={[{ label: 'Last 7 days', range: () => [addDays(today(), -6), today()] }]}
/>` },
      { title: 'The native picker instead', note: 'For the system’s own picker (the iOS wheel or inline calendar, the Android dialog), use @react-native-community/datetimepicker. It needs a native build: in Expo, npx expo install @react-native-community/datetimepicker (SDK 58 bundles 9.2.1); in bare React Native, install it and run pod-install. It looks different on each platform and does not follow your theme; Drawing Book’s pickers are the same everywhere, need nothing installed and work on the web.', lang: 'TSX',
        code: `import DateTimePicker from '@react-native-community/datetimepicker'
import { isoDate } from '@sarvika/drawingbook-react-native'

<DateTimePicker
  value={new Date(\`\${due}T00:00\`)}
  mode="date"
  onChange={(_, d) => d && setDue(isoDate(d))}   // back to yyyy-MM-dd
/>` },
    ],
    whenToUse: ['Any date in a form: due dates, birthdays, a start date.', 'A range for a report or a filter, with presets for the common ones.'],
    dont: ['Leave people paging month by month to a far date: the month name opens a year of months, and its arrows move by year.'],
  },
  {
    id: 'time-input', group: 'Components', sub: 'Date and time', title: 'Time field', icon: Clock3, file: 'src/components/DateInput.tsx', imports: ['TimeInput', 'DateTimeInput', 'HourCycleProvider'],
    description: 'A time, or a day and a time, in a form. The sheet shows every hour and the minute marks at once, so a time is two taps; 12- or 24-hour from HourCycleProvider.',
    examples: [
      { title: 'Shift and meeting', render: TimeFieldScreen, screen: { title: 'Schedule', back: 'Team', background: 'surface', height: 560 },
        tryHint: 'Switch to 12-hour: every field follows. End cannot be before Start. In Meeting, pick a day, then an hour and a minute.',
        code: `<HourCycleProvider hourCycle={12}>
  <TimeInput label="Start" value={start} onChange={setStart} step={15} />
  <TimeInput label="End" value={end} onChange={setEnd} min={start} step={15} />
  <DateTimeInput label="Meeting" value={when} onChange={setWhen} min="2026-03-10T09:00" />
</HourCycleProvider>` },
    ],
    whenToUse: ['Times in forms: shifts, reminders, appointments.', 'Values are HH:mm and yyyy-MM-ddTHH:mm, 24-hour, whatever the display.'],
    dont: ['Store the shown text (“2:30 PM”): store the value and format it with formatTime.'],
  },
  {
    id: 'checkbox', group: 'Components', sub: 'Form inputs', title: 'Checkbox', icon: SquareCheck, file: 'src/components/Choice.tsx', imports: ['Checkbox'],
    description: 'Turns an option on or off as part of a form that is saved later.',
    examples: [{ title: 'Checkboxes', render: CheckboxScreen, screen: { title: 'Entry options', back: 'New entry', height: 360 }, tryHint: 'Tap a row to tick it. Locked cannot change.', code: `<Checkbox label="Urgent" checked={urgent} onChange={setUrgent} />` }],
  },
  {
    id: 'switch', group: 'Components', sub: 'Form inputs', title: 'Switch', icon: ToggleRight, file: 'src/components/Choice.tsx', imports: ['Switch'],
    description: 'Turns a setting on or off right away, without a save button.',
    examples: [{ title: 'Switch', render: SwitchScreen, screen: { title: 'Notifications', tab: 'Settings', height: 450 }, tryHint: 'Changes apply right away, with no Save button.', code: `<Switch label="Daily reminder" checked={on} onChange={setOn} />` }],
  },
  {
    id: 'segmented', group: 'Components', sub: 'Form inputs', title: 'Segmented switch', icon: SlidersHorizontal, file: 'src/components/Segmented.tsx', imports: ['Segmented'],
    description: 'Picks one of two to four views of the same content.',
    examples: [{ title: 'Group by', render: SegmentedScreen, screen: { title: 'Hours', tab: 'Home', height: 500 }, tryHint: 'Switch between Day, Week and Month: the list changes.', code: `type Group = 'day' | 'week' | 'month'

const options: { value: Group; label: string }[] = [
  { value: 'day', label: 'Day' },
  { value: 'week', label: 'Week' },
  { value: 'month', label: 'Month' },
]
const [group, setGroup] = useState<Group>('week')

<Segmented label="Group by" value={group} onChange={setGroup} options={options} />` }],
  },
  {
    id: 'avatar', group: 'Components', sub: 'Display', title: 'Avatar', icon: CircleUser, file: 'src/components/Avatar.tsx', imports: ['Avatar', 'AvatarStack'],
    description: 'A person: their photo over their initials on one of seven tints. A photo that is slow or fails leaves the initials, so the avatar never goes blank or changes size.',
    examples: [
      { title: 'People, a stack and sizes', render: AvatarScreen, screen: { title: 'Team', tab: 'Team', height: 660 },
        tryHint: 'Kim has no photo and Ravi’s fails to load: both show initials. The tint comes from the name (or a seed such as the user id), so it is the same on the web.',
        code: `<ListItem
  title="Ana López"
  leading={<Avatar name="Ana López" src={user.photoUrl} status="online" size={40} />}
/>

<Avatar name="Ana López" alone />   // no name beside it: read as the name

<AvatarStack people={members} max={4} />` },
    ],
    whenToUse: ['Wherever a person appears: list rows, comments, assignees.', 'Pass seed={user.id} so the tint stays when a name is edited.'],
    dont: ['Use it for a company, an app or an event: use IconMark.'],
  },
  {
    id: 'image', group: 'Components', sub: 'Display', title: 'Image', icon: ImageIcon, file: 'src/components/Image.tsx', imports: ['Image'],
    description: 'A picture in a box of a known shape: a skeleton while it loads, then the picture, or a quiet fallback if it fails. Built on React Native’s Image.',
    examples: [
      { title: 'Card, grid and a failed load', render: ImageScreen, screen: { title: 'Gallery', back: 'Albums', height: 560 },
        code: `<Image source={{ uri: post.cover }} alt="Hills over a lake" aspectRatio={16 / 9} radius="item" />
<Image source={require('./logo.png')} alt="" width={48} height={48} />   // alt="": decoration` },
      { title: 'With expo-image', note: 'For disk caching, blurhash placeholders or animated formats, use expo-image (Expo) or another image library directly, with the same tokens for the corners.', lang: 'TSX',
        code: `import { Image as ExpoImage } from 'expo-image'
import { radius } from '@sarvika/drawingbook-react-native'

<ExpoImage source={post.cover} placeholder={{ blurhash: post.blurhash }}
  style={{ aspectRatio: 16 / 9, borderRadius: radius.item }} contentFit="cover" />` },
    ],
    whenToUse: ['Photos and pictures from your data, with a fixed aspect ratio so the page does not jump.', 'Write alt for what the picture shows; alt="" hides a decorative one from screen readers.'],
  },
  {
    id: 'icon', group: 'Components', sub: 'Display', title: 'Icon', icon: Shapes, file: 'src/components/Icon.tsx', imports: ['Icon', 'IconMark'],
    description: 'Any icon component on the icon size scale, in a color by job; and IconMark, an icon on a tinted circle or square. The library ships no icon set: bring lucide-react-native or your own.',
    examples: [
      { title: 'Sizes, tones and marks', render: IconScreen, screen: { title: 'Icons', back: 'Settings', height: 560 },
        code: `import { Bell, Receipt } from 'lucide-react-native'

<Icon icon={Bell} size="lg" tone="accent" />
<Icon icon={Bell} label="Notifications on" />   // read out; otherwise hidden
<IconMark icon={Receipt} tone="ok" size={32} />` },
      { title: 'Set up lucide', note: 'lucide-react-native draws with react-native-svg. Both work in Expo and bare React Native; in bare apps, install the pods on iOS.', lang: 'Shell',
        code: `npx expo install lucide-react-native react-native-svg
# bare React Native
npm install lucide-react-native react-native-svg && npx pod-install` },
      { title: 'Your own icons', note: 'Any component that takes size and color works, such as an SVG from your designer turned into a component, or an @expo/vector-icons icon wrapped to those props.', lang: 'TSX',
        code: `import Svg, { Path } from 'react-native-svg'

export function Logo({ size = 16, color = 'black' }: { size?: number; color?: string }) {
  return <Svg width={size} height={size} viewBox="0 0 24 24"><Path d="M4 4h16v16H4z" fill={color} /></Svg>
}

<Icon icon={Logo} size="md" tone="accent" />` },
    ],
    whenToUse: ['Next to text, in the size of that text.', 'Give a label only when nothing next to the icon says the same.'],
  },
  {
    id: 'swiper', group: 'Components', sub: 'Display', title: 'Swiper', icon: GalleryHorizontal, file: 'src/components/Swiper.tsx', imports: ['Swiper'],
    description: 'Pages side by side, one at a time: photos, an introduction, cards. Swipe, tap a dot, or use the arrows on the web. Built on FlatList paging, so it needs nothing installed.',
    examples: [
      { title: 'A photo gallery', render: SwiperScreen, screen: { title: 'Trip', back: 'Trips', background: 'surface', height: 520 },
        tryHint: 'Drag the photo sideways or tap a dot. Turn on autoplay: it stops while a finger is on it.',
        code: `<Swiper
  items={places}
  keyExtractor={(p) => p.id}
  label="Places"                 // read as "Places, 2 of 3"
  index={index}
  onIndexChange={setIndex}
  aspectRatio={4 / 3}
  renderItem={(p) => <Image source={p.source} alt={p.name} width="100%" height="100%" radius="none" />}
/>` },
      { title: 'An introduction', render: OnboardingScreen, screen: { title: 'Welcome', background: 'surface', height: 420 },
        tryHint: 'Next moves the swiper, as it is controlled through index.',
        code: `<Swiper items={steps} index={index} onIndexChange={setIndex} height={220} renderItem={(s) => <Step {...s} />} />
<Button variant="primary" onPress={() => setIndex(index + 1)}>Next</Button>` },
      {
        title: 'Platforms',
        render: () => (
          <Stack gap={3}>
            <Row label="Readers"><Text size="sm">The dots are one adjustable control: swipe up or down on it to turn the page. Pages out of view are hidden, so reading stays on the page shown.</Text></Row>
            <Row label="Autoplay"><Text size="sm">Stops while touched, when the phone asks for less motion, and while VoiceOver or TalkBack is on.</Text></Row>
            <Row label="Web"><Text size="sm">Arrows show by default, and each dot is a button. Scrolling snaps with CSS scroll-snap.</Text></Row>
          </Stack>
        ),
      },
      { title: 'A native pager instead', note: 'For pages that hold their own scrolling or heavy content, react-native-pager-view uses the platform pager (ViewPager2 on Android). It needs a native build: npx expo install react-native-pager-view, or npm install and pod-install in bare React Native. It has no web version.', lang: 'TSX',
        code: `import PagerView from 'react-native-pager-view'

<PagerView style={{ flex: 1 }} initialPage={0} onPageSelected={(e) => setIndex(e.nativeEvent.position)}>
  {steps.map((s, i) => <Step key={i} {...s} />)}
</PagerView>` },
    ],
    whenToUse: ['A few related pages that people browse in order: photos, an introduction.', 'Fewer than about ten pages; for more, use a grid or a list.'],
    dont: ['Hide important actions on a later page: many people never swipe.', 'Autoplay text people need to read.'],
  },
  {
    id: 'badge', group: 'Components', sub: 'Labels', title: 'Badge', icon: Tag, file: 'src/components/Badge.tsx', imports: ['Badge'],
    description: 'A short status or count next to the thing it describes.',
    examples: [
      { title: 'Tones and variants', render: BadgeScreen, screen: { title: 'Invoices', tab: 'Entries', height: 600 }, tryHint: 'Soft badges in a list; every tone and variant under it.', code: `<Badge tone="green">Paid</Badge>
<Badge tone="red" variant="solid">Overdue</Badge>` },
    ],
  },
  {
    id: 'chip', group: 'Components', sub: 'Labels', title: 'Chip', icon: Tags, file: 'src/components/Chip.tsx', imports: ['Chip'],
    description: 'A filter, a choice or a chosen value in a pill you can press or remove. For a read-only status use Badge.',
    examples: [
      { title: 'Filters and tags', render: ChipScreen, screen: { title: 'Invoices', tab: 'Entries', background: 'surface', height: 460 },
        tryHint: 'Tap the filters to turn them on and off. Remove a tag with its ×, or type one and press Enter.',
        code: `<Chip selected={on} onPress={toggle}>Paid</Chip>
<Chip size="sm" onRemove={() => remove(tag)}>{tag}</Chip>` },
    ],
    whenToUse: ['A row of filters over a list.', 'The values chosen in a field, each with its own remove button.'],
    dont: ['Show a status with it: use Badge, which cannot be pressed.'],
  },
  {
    id: 'toast', group: 'Components', sub: 'Feedback', title: 'Toast', icon: MessageSquare, file: 'src/components/Toast.tsx', imports: ['Toaster', 'toast'],
    description: 'A short message after an action. It closes by itself; errors stay longer.',
    examples: [{ title: 'Kinds', render: ToastScreen, screen: { title: 'Share entry', back: 'Entries', height: 400 }, tryHint: 'Each button shows its toast at the top of the screen.', code: `toast.success('Invoice sent', { description: 'To accounts@northwind.com' })
toast('Entry deleted', { action: { label: 'Undo', onPress: restore } })` }],
  },
  {
    id: 'progress', group: 'Components', sub: 'Feedback', title: 'Progress', icon: ChartNoAxesGantt, file: 'src/components/Progress.tsx', imports: ['Progress', 'ProgressNote'],
    description: 'How far along something is, from 0 to 1, on a pale accent track; or a running bar when there is no known end. ProgressNote says the state in words under it.',
    examples: [
      { title: 'Upload, budget and sync', render: ProgressScreen, screen: { title: 'Activity', tab: 'Home', height: 640 },
        tryHint: 'The upload glides as it fills and turns green when done. The budget has a marker where the quarter is.',
        code: `<Progress label="Uploading receipts.zip" value={sent} />
<Progress label="Q1 budget" value={0.82} marker={0.66} state="warn" valueText="82% used" />
<ProgressNote state="warn" detail="₹8.2L of ₹10L">Ahead of plan</ProgressNote>
<Progress label="Syncing" indeterminate />` },
    ],
    whenToUse: ['A task with a known size: an upload, steps of a form, a budget.', 'For loading content, use Skeleton; for a short wait in a button, its loading state.'],
    dont: ['Let color carry the meaning alone: say the state in ProgressNote or next to the bar.'],
  },
  {
    id: 'notice', group: 'Components', sub: 'Feedback', title: 'Notice', icon: Megaphone, file: 'src/components/Notice.tsx', imports: ['Notice'],
    description: 'A message that stays in the page until it is dealt with: a mark in the tone, a title, a line, an action and an optional close button.',
    examples: [
      { title: 'Tones and variants', render: NoticeScreen, screen: { title: 'Billing', back: 'Settings', height: 600 },
        tryHint: 'Close the first one: it fades out, then the page removes it.',
        code: `<Notice tone="warn" variant="outline" title="Bank feed paused" action={<Button size="sm">Reconnect</Button>}>
  Entries after 12 March are not in sync.
</Notice>
<Notice tone="bad" alert title="Payment failed" />   // read at once
<Notice tone="info" title="New: recurring invoices" onDismiss={hide} appear />` },
    ],
    whenToUse: ['A state of the page: paused, failed, new, needs attention.', 'For a message after an action that goes away by itself, use toast.'],
    dont: ['Use alert for every notice: only for an error that blocks, since screen readers interrupt for it.'],
  },
  {
    id: 'loading', group: 'Components', sub: 'Feedback', title: 'Loading', icon: Loader, file: 'src/components/States.tsx', imports: ['Skeleton'],
    description: 'Skeletons in the shape of the content while it loads.',
    examples: [{ title: 'Skeleton', render: LoadingScreen, screen: { title: 'Inbox', tab: 'Home', height: 420 }, tryHint: 'The shape of the screen while its content loads.', code: `<Skeleton width="60%" />
<Skeleton shape="block" />` }],
  },
  {
    id: 'empty', group: 'Components', sub: 'Feedback', title: 'Empty state', icon: Inbox, file: 'src/components/States.tsx', imports: ['Empty'],
    description: 'What a screen shows when there is nothing yet, and what to do about it.',
    examples: [
      { title: 'With an action', render: EmptyScreen, screen: { title: 'Entries', tab: 'Entries', height: 420 },
        code: `<Empty title="No entries yet" action={<Button variant="primary">Add entry</Button>}>
  Your hours show up here as you add them.
</Empty>` },
      { title: 'Compact', render: EmptyCompactScreen, screen: { title: 'Review', tab: 'Team', height: 360 }, tryHint: 'Compact, for an empty list inside a card or a sheet.',
        code: `<Empty compact tone="ok" title="All caught up">Nothing waits for your review.</Empty>` },
    ],
  },
  {
    id: 'modal', group: 'Components', sub: 'Dialogs and panels', title: 'Modal', icon: RectangleHorizontal, file: 'src/components/Overlay.tsx', imports: ['Modal'],
    description: 'Asks for a decision before going on. Keep it to one question.',
    examples: [{ title: 'Confirm a delete', render: ModalScreen, screen: { title: 'Entry', back: 'Entries', height: 420 }, tryHint: 'Tap Delete entry.', code: `<Modal open={open} title="Delete this entry?" onClose={close} footer={buttons}>
  <Text tone="muted">This cannot be undone.</Text>
</Modal>` }],
  },
  {
    id: 'confirm', group: 'Components', sub: 'Dialogs and panels', title: 'Confirm dialog', icon: ShieldQuestion, file: 'src/components/Confirm.tsx', imports: ['ConfirmHost', 'confirmDialog', 'confirmThen'],
    description: 'Asks before an action that cannot be undone, from anywhere in your code: confirmDialog() returns a promise of the answer. A ConfirmHost mounted once shows the questions one at a time.',
    examples: [
      { title: 'Delete and stop', render: ConfirmScreen, screen: { title: 'Invoices', tab: 'Entries', height: 520 },
        tryHint: 'Delete a draft: the dialog asks first, with a red button. Stopping sync is a plain question.',
        code: `// Once, near the root, next to the Toaster
<ConfirmHost />

// Anywhere
if (await confirmDialog({ title: 'Delete INV-104?', message: 'This cannot be undone.', confirmLabel: 'Delete' })) {
  remove(invoice)
}

confirmThen({ title: 'Stop syncing?', message: '…', confirmLabel: 'Stop sync', tone: 'default' }, stopSync)` },
      {
        title: 'Platforms',
        render: () => (
          <Stack gap={3}>
            <Row label="Cancel"><Text size="sm">The scrim, the close button and Android’s back button all answer no.</Text></Row>
            <Row label="No host"><Text size="sm">Without a ConfirmHost mounted, confirmDialog answers no at once and warns in the console, so nothing destructive runs.</Text></Row>
            <Row label="Native alert"><Text size="sm">For the system’s own dialog, React Native’s Alert.alert still works; this one follows your theme and works the same on the web.</Text></Row>
          </Stack>
        ),
      },
    ],
    whenToUse: ['Before deleting, sending or stopping something that cannot be undone.', 'Name the action on the button: Delete, not OK.'],
    dont: ['Ask for actions that can be undone: do them and offer Undo in a toast.'],
  },
  {
    id: 'sheet', group: 'Components', sub: 'Dialogs and panels', title: 'Bottom sheet', icon: PanelBottom, file: 'src/components/Overlay.tsx', imports: ['BottomSheet'],
    description: 'Choices and filters from the bottom of the screen. Drag it down to close.',
    examples: [{ title: 'Filters', render: SheetScreen, screen: { title: 'Entries', tab: 'Entries', height: 520 }, tryHint: 'Tap Filters. Drag the sheet down or tap outside it to close.', code: `<BottomSheet open={open} onClose={close} title="Filters" footer={apply}>
  …
</BottomSheet>` }],
  },
  {
    id: 'card', group: 'Components', sub: 'Layout', title: 'Card', icon: LayoutGrid, file: 'src/components/Surface.tsx', imports: ['Card'],
    description: 'Groups related content on a raised surface, with an optional title and actions.',
    examples: [{ title: 'Card', render: CardScreen, screen: { title: 'Home', tab: 'Home', height: 470 }, code: `<Card title="This week" note="Mon 14 – Sun 20 Dec" actions={<Badge tone="green">On track</Badge>}>
  …
</Card>` }],
  },
  {
    id: 'stack', group: 'Components', sub: 'Layout', title: 'Stack and surface', icon: Layers, file: 'src/components/Stack.tsx', imports: ['Stack', 'Surface'],
    description: 'Stack lays out children in a row or column with a gap on the 4 px grid.',
    examples: [{ title: 'Row and column', render: StackScreen, screen: { title: 'Layout', back: 'Components', height: 300 }, code: `<Stack direction="row" gap={2} align="center">…</Stack>` }],
  },
  {
    id: 'screen', group: 'Components', sub: 'Layout', title: 'Screen', icon: Smartphone, file: 'src/components/Layout.tsx', imports: ['Screen', 'InsetsProvider'],
    description: 'A whole screen: the background, the safe areas, the keyboard, scrolling and pull to refresh, and a footer pinned above the keyboard for the main action.',
    examples: [
      { title: 'A form screen', render: ProfileFormScreen, screen: { title: 'Profile', back: 'Settings', height: 520, background: 'surface', fill: true },
        tryHint: 'Clear the email to see the error and the disabled Save. Save shows a toast.',
        code: `<Screen scroll background="surface" footer={<Button variant="primary" block onPress={save}>Save</Button>}>
  <FormSection title="Profile" description="Shown to your team.">
    <Field label="Name"><Input value={name} onChangeText={setName} /></Field>
  </FormSection>
</Screen>` },
      { title: 'Safe areas', note: 'Drawing Book has no native code, so it does not measure the notch and the home indicator itself. Pass the insets from react-native-safe-area-context once at the root (the CLI does this).',
        lang: 'TSX', file: 'Providers.tsx',
        code: `import type { ReactNode } from 'react'
import { SafeAreaProvider, useSafeAreaInsets } from 'react-native-safe-area-context'
import { InsetsProvider } from '@sarvika/drawingbook-react-native'

function Insets({ children }: { children: ReactNode }) {
  return <InsetsProvider insets={useSafeAreaInsets()}>{children}</InsetsProvider>
}

export function Providers({ children }: { children: ReactNode }) {
  return (
    <SafeAreaProvider>
      <Insets>{children}</Insets>
    </SafeAreaProvider>
  )
}` },
      { title: 'Under a navigation header', note: 'The header already keeps clear of the notch: leave out the top edge.', lang: 'TSX',
        code: `<Screen scroll edges={['bottom', 'left', 'right']}>…</Screen>` },
    ],
    whenToUse: [
      'The root view of every screen, so backgrounds, safe areas and the keyboard work the same everywhere.',
      'scroll for forms and content; leave it out when the screen holds a List, which scrolls itself.',
      'footer for the one main action of the screen. It stays above the keyboard and the home indicator.',
    ],
  },
  {
    id: 'form-section', group: 'Components', sub: 'Layout', title: 'Form section', icon: ClipboardList, file: 'src/components/Layout.tsx', imports: ['FormSection'],
    description: 'A group of fields under a title, with the spacing forms use everywhere. Several make a form.',
    examples: [
      { title: 'Two sections', render: ProfileFormScreen, screen: { title: 'Profile', back: 'Settings', height: 520, background: 'surface', fill: true },
        code: `<FormSection title="Notifications" footer="You can change these at any time.">
  <Switch label="Weekly digest" checked={digest} onChange={setDigest} />
  <Switch label="Mentions" checked={mentions} onChange={setMentions} />
</FormSection>` },
    ],
    whenToUse: [
      'Split a long form into named groups; the title is read as a heading.',
      'Put the fields in Field, so labels, hints and errors line up.',
    ],
  },
  {
    id: 'keyboard', group: 'Components', sub: 'Layout', title: 'Keyboard', icon: KeyboardIcon, file: 'src/components/Layout.tsx', imports: ['KeyboardAware', 'useKeyboard'],
    description: 'Keeps inputs and their actions above the software keyboard, the same way on iOS and Android. Screen uses it already.',
    examples: [
      { title: 'An input pinned at the bottom', render: CommentScreen, screen: { title: 'Review', back: 'Entries', height: 460, fill: true },
        tryHint: 'Type a comment and press Enter or Send. On a phone the input rises with the keyboard.',
        code: `<KeyboardAware>
  <Comments />
  <Composer />
</KeyboardAware>` },
      { title: 'Read the keyboard', note: 'For a layout of your own: whether the keyboard is up, its height and where its top edge is.', lang: 'TSX',
        code: `const { shown, height } = useKeyboard()` },
      { title: 'With Keyboard Controller', note: 'Optional. Moves frame by frame with the keyboard, also while it is dragged down. Needs react-native-keyboard-controller (and Reanimated), KeyboardProvider at the root (npx @sarvika/drawingbook-react-native add keyboard does both) and a native build.',
        lang: 'TSX', file: 'ChatScreen.tsx',
        code: `import { KeyboardAware } from '@sarvika/drawingbook-react-native/keyboard'

// verticalOffset: the height of a navigation header above this view
<KeyboardAware verticalOffset={headerHeight}>
  <MessageList messages={messages} me={userId} />
  <Composer value={text} onChangeText={setText} onSend={send} />
</KeyboardAware>` },
      {
        title: 'Platforms',
        render: () => (
          <Stack gap={3}>
            <Row label="iOS"><Text size="sm">Follows the keyboard as it starts to move, with its animation.</Text></Row>
            <Row label="Android"><Text size="sm">Moves once the keyboard is up. Works edge to edge; where the window already shrinks (adjustResize), nothing moves twice.</Text></Row>
            <Row label="Web"><Text size="sm">There is no keyboard event: the layout stays as it is.</Text></Row>
          </Stack>
        ),
      },
    ],
    whenToUse: ['A screen not built with Screen that has inputs near the bottom.', 'A composer pinned under a list.'],
    dont: ['Nest it inside Screen: Screen already keeps its content above the keyboard.'],
  },
  {
    id: 'list', group: 'Components', sub: 'Lists', title: 'List', icon: ListIcon, file: 'src/components/List.tsx', imports: ['List', 'ListItem'],
    description: 'A FlatList with the library\'s rows and the states a data list needs: skeleton rows, empty, error with Retry, pull to refresh and paging.',
    examples: [
      { title: 'A team list', render: PeopleListScreen, screen: { title: 'Team', tab: 'Team', height: 540, background: 'surface', fill: true },
        tryHint: 'Scroll to the end to load the next page (30 people in all). Switch the state to see loading, empty and error.',
        code: `<List
  data={people}
  keyExtractor={(p) => p.id}
  renderItem={({ item }) => <ListItem title={item.name} subtitle={item.email} onPress={() => open(item)} />}
  loading={isLoading}
  error={error && 'Could not load the team'}
  onRetry={refetch}
  empty={<Empty title="No one here yet" />}
  refreshing={isRefetching}
  onRefresh={refetch}
  hasMore={hasNextPage}
  loadingMore={isFetchingNextPage}
  onLoadMore={fetchNextPage}
/>` },
      { title: 'Load more with a button', note: 'In place of loading at the end of the list.', lang: 'TSX', code: `<List data={items} renderItem={renderItem} hasMore={hasMore} onLoadMore={next} loadMore="button" />` },
      {
        title: 'Platforms',
        render: () => (
          <Stack gap={3}>
            <Row label="Refresh"><Text size="sm">Pull to refresh works on iOS and Android; on the web there is no pull gesture.</Text></Row>
            <Row label="Paging"><Text size="sm">onLoadMore is asked once per page, even when the list reports its end several times.</Text></Row>
            <Row label="FlashList"><Text size="sm">ListItem, ListSeparator, ListSkeleton and ListFooter work inside @shopify/flash-list for very long lists.</Text></Row>
          </Stack>
        ),
      },
    ],
    whenToUse: ['Rows that come from data, any length.', 'variant="inset" for rows in a card, as in a settings screen.'],
    dont: ['Put a List inside a scrolling Screen: give the List the whole screen instead.'],
  },
  {
    id: 'sectioned-list', group: 'Components', sub: 'Lists', title: 'Sectioned list', icon: CalendarDays, file: 'src/components/List.tsx', imports: ['SectionedList', 'ListItem'],
    description: 'A SectionList with a small header over each section; inset, each section is a card. The same states as List.',
    examples: [
      { title: 'A schedule', render: ScheduleScreen, screen: { title: 'Schedule', tab: 'Home', height: 520, fill: true },
        code: `<SectionedList
  variant="inset"
  sections={[{ title: 'Today', data: today }, { title: 'Tomorrow', data: tomorrow }]}
  keyExtractor={(m) => m.id}
  renderItem={({ item }) => <ListItem title={item.title} subtitle={item.time} chevron onPress={() => open(item)} />}
/>` },
    ],
    whenToUse: ['Rows grouped by day, letter or status.', 'Plain lists keep the headers stuck to the top while scrolling; inset ones do not.'],
  },
  {
    id: 'list-group', group: 'Components', sub: 'Lists', title: 'List group', icon: Settings, file: 'src/components/List.tsx', imports: ['ListGroup', 'ListItem'],
    description: 'A few rows that do not come from data, such as a settings screen. ListItem takes a title, a value, a chevron, or a layout of its own.',
    examples: [
      { title: 'Settings', render: SettingsScreen, screen: { title: 'Settings', tab: 'Settings', height: 480 },
        code: `<ListGroup header="Preferences" footer="Push notifications need permission on the phone.">
  <ListItem leading={<BellIcon />}><Switch label="Push notifications" checked={push} onChange={setPush} /></ListItem>
  <ListItem title="Theme" value="System" chevron onPress={openTheme} />
</ListGroup>` },
    ],
    whenToUse: ['Settings, details and menus.', 'tone="danger" for a row such as Sign out or Delete account.'],
  },
  {
    id: 'chat', group: 'Components', sub: 'Chat', title: 'Conversation', icon: MessagesSquare, file: 'src/components/Chat.tsx', imports: ['MessageList', 'Composer', 'KeyboardAware'],
    description: 'A conversation, newest at the bottom: it follows new messages, keeps your place when you scroll up, loads earlier messages at the top, and keeps the composer above the keyboard.',
    examples: [
      { title: 'One to one', render: ConversationScreen, screen: { title: 'Ana Lopez', back: 'Chats', height: 560, fill: true, action: <ReceiveButton /> },
        tryHint: 'Send a message: it goes Sending, Sent, Delivered, then Read when Ana answers. Put "fail" in one to see Retry. Scroll up and tap the bubble icon in the bar to receive a message.',
        code: `const [text, setText] = useState('')

<KeyboardAware>
  <MessageList
    messages={messages}          // oldest first
    me={userId}
    typing={typingNames}
    onRetry={(m) => resend(m)}
    onLoadOlder={fetchOlder}
    hasOlder={hasOlder}
    loadingOlder={isFetchingOlder}
  />
  <Composer
    value={text}
    onChangeText={setText}
    onSend={(t) => { send(t); setText('') }}
  />
</KeyboardAware>` },
      { title: 'Group chat', note: 'With authors, others\u2019 names show on the first message of a run and their avatars on the last.',
        render: GroupConversationScreen, screen: { title: 'Budget review', back: 'Chats', height: 520, fill: true, action: <ReceiveButton /> },
        code: `<MessageList
  messages={messages}
  me={userId}
  authors={{ ana: { name: 'Ana Lopez', avatar: <Avatar name="Ana Lopez" /> } }}
/>` },
      { title: 'With a navigation header', note: 'Under a native-stack header, take its height off with the Keyboard Controller version (see Keyboard), or use Screen, which measures where it is on screen.', lang: 'TSX',
        code: `<Screen padding={0} gap={0} edges={['left', 'right']}>
  <MessageList messages={messages} me={userId} />
  <Composer value={text} onChangeText={setText} onSend={send} />
</Screen>` },
      {
        title: 'Platforms',
        render: () => (
          <Stack gap={3}>
            <Row label="Scroll"><Text size="sm">An inverted FlatList: it opens at the newest message without a jump, and keeps your place when messages arrive above (maintainVisibleContentPosition, iOS and Android).</Text></Row>
            <Row label="Keyboard"><Text size="sm">Dragging the list down hides the keyboard (interactively on iOS). For frame-accurate movement with the keyboard use the Keyboard Controller version of KeyboardAware.</Text></Row>
            <Row label="Readers"><Text size="sm">Each bubble reads as who, what, when and its status. Android's TalkBack can read an inverted list from the bottom up; test the order with your content.</Text></Row>
            <Row label="Web"><Text size="sm">Enter sends and Shift+Enter adds a line. The page keeps its place less exactly when earlier messages load.</Text></Row>
          </Stack>
        ),
      },
    ],
    whenToUse: ['Support chats, comments, team messages: text from two or more people in time order.', 'Pass messages oldest first; the list draws them newest at the bottom.'],
    dont: ['Reverse the messages yourself: MessageList does it.', 'Put the conversation in a scrolling Screen: the list scrolls itself.'],
  },
  {
    id: 'message-bubble', group: 'Components', sub: 'Chat', title: 'Message bubble', icon: MessageCircle, file: 'src/components/Chat.tsx', imports: ['MessageBubble'],
    description: 'One message: your own on the right in accent with whether it was sent and read; others on the left, with their name and avatar in group chats.',
    examples: [
      { title: 'States', render: BubbleStatesScreen, screen: { title: 'Bubbles', back: 'Chats', height: 520 },
        code: `<MessageBubble mine text="See you at 2" time="09:42" status="read" />
<MessageBubble mine text="Hello" status="failed" onRetry={resend} />
<MessageBubble text="Morning!" author="Ana Lopez" avatar={<Avatar name="Ana Lopez" />} />` },
    ],
    whenToUse: ['Inside MessageList\u2019s renderMessage, to add content under the text (an image, a file) with children.'],
  },
  {
    id: 'composer', group: 'Components', sub: 'Chat', title: 'Composer', icon: SendHorizontal, file: 'src/components/Chat.tsx', imports: ['Composer'],
    description: 'The bar under a conversation: a field that grows with the text and a send button that is on only when there is something to send.',
    examples: [
      { title: 'With an attach button', render: ComposerScreen, screen: { title: 'New message', back: 'Chats', height: 420, fill: true },
        tryHint: 'Type and send. While it sends, the button shows a spinner.',
        code: `<Composer
  value={text}
  onChangeText={setText}
  onSend={(t) => { send(t); setText('') }}
  sending={isSending}
  leading={<AttachButton />}
/>` },
    ],
    whenToUse: ['Under a MessageList, or under comments.', 'It keeps clear of the home indicator while the keyboard is down; set bottomInset={false} above a tab bar.'],
  },
  {
    id: 'swipe-actions', group: 'Integrations', title: 'Swipe actions', icon: Hand, file: 'src/gestures/index.tsx', imports: ['SwipeRow'], subpath: '/gestures',
    description: 'Rows that slide sideways to show actions, as in Mail. From @sarvika/drawingbook-react-native/gestures, built on Gesture Handler\'s ReanimatedSwipeable.',
    examples: [
      { title: 'Install', lang: 'Shell', note: 'Gesture Handler 2.24 or later (or 3) and Reanimated, with GestureHandlerRootView at the root. The command line does all three; a bare app then runs pod-install and rebuilds.',
        code: `npx @sarvika/drawingbook-react-native add gestures` },
      { title: 'Invoices', render: SwipePreview, screen: { title: 'Invoices', back: 'Billing', height: 300 },
        code: `import { SwipeRow } from '@sarvika/drawingbook-react-native/gestures'

<SwipeRow
  start={[{ label: 'Archive', icon: Archive, onPress: () => archive(item) }]}
  end={[{ label: 'Delete', icon: Trash2, tone: 'danger', onPress: () => confirmThen({ title: 'Delete this invoice?' }, () => remove(item)) }]}
>
  <ListItem title={item.title} subtitle={item.note} onPress={() => open(item)} />
</SwipeRow>` },
      {
        title: 'Platforms',
        render: () => (
          <Stack gap={3}>
            <Row label="Readers"><Text size="sm">VoiceOver and TalkBack cannot swipe a row, so its actions are also in the row’s actions menu (rotor “Actions”, or TalkBack’s actions). ListItem lists them itself; a custom row spreads rowActionProps(useRowActions()).</Text></Row>
            <Row label="Sides"><Text size="sm">start and end follow the reading direction: in right-to-left languages, start is on the right.</Text></Row>
            <Row label="Web"><Text size="sm">Gesture Handler drags with a mouse too; the actions menu is not on the web, so keep the actions reachable elsewhere, such as on the detail screen.</Text></Row>
          </Stack>
        ),
      },
    ],
    whenToUse: ['One or two quick actions on rows of a list people work through, such as archive and delete.'],
    dont: ['Make a swipe the only way to an action: it is hidden until found.', 'Delete on a full swipe without a way back: ask, or offer Undo in a toast.'],
  },
  {
    id: 'blur', group: 'Integrations', title: 'Blur', icon: SwatchBook, file: 'src/blur/index.tsx', imports: ['BlurSurface', 'BlurTarget'], subpath: '/blur',
    description: 'A frosted surface for bars and panels over content, tinted with the theme. From @sarvika/drawingbook-react-native/blur, built on expo-blur 55 or later.',
    examples: [
      { title: 'Install', lang: 'Shell', note: 'Expo: the first line. Bare React Native needs Expo modules once (the second line), then pod-install and a rebuild.',
        code: `npx expo install expo-blur
npx install-expo-modules@latest && npm install expo-blur` },
      { title: 'A frosted card', render: BlurPreview, screen: { title: 'Trip', back: 'Trips', height: 440 },
        tryHint: 'This preview uses the browser’s backdrop blur. On phones, BlurSurface uses the native blur.',
        code: `import { BlurSurface } from '@sarvika/drawingbook-react-native/blur'

<BlurSurface material="regular" style={{ position: 'absolute', left: 12, right: 12, bottom: 12, padding: 14 }}>
  <Text weight="semibold">Sam dunes</Text>
</BlurSurface>` },
      { title: 'Android', note: 'Android blurs only what is inside a BlurTarget, and only on Android 12 or later; elsewhere it shows the see-through fill. Give the content a ref and pass it as target. The surface must sit outside the target.', lang: 'TSX',
        code: `const content = useRef(null)

<BlurTarget ref={content} style={{ flex: 1 }}>
  <Photos />
</BlurTarget>
<BlurSurface target={content} style={styles.bar}>…</BlurSurface>` },
      {
        title: 'Platforms',
        render: () => (
          <Stack gap={3}>
            <Row label="iOS"><Text size="sm">Native blur. With Reduce Transparency on, the surface is solid.</Text></Row>
            <Row label="Android"><Text size="sm">Real blur on 12+ with a target; see-through fill otherwise. Blur costs frames on older phones, which is why it is off without a target.</Text></Row>
            <Row label="Web"><Text size="sm">CSS backdrop-filter.</Text></Row>
          </Stack>
        ),
      },
    ],
    whenToUse: ['A bar or panel over moving content: a tab bar over a feed, a caption over a photo.'],
    dont: ['Put long text on blur: contrast changes with what is behind. Use a Card.'],
  },
  {
    id: 'transitions', group: 'Integrations', title: 'Screen transitions', icon: ArrowRightLeft, file: 'src/theme/transitions.ts', imports: ['screenTransitions', 'useScreenTransitions'],
    description: 'Named presets for React Navigation’s native stack, so screens enter the same way across the app. Plain option objects: the package imports nothing from React Navigation.',
    examples: [
      { title: 'The presets', render: TransitionsTable },
      { title: 'Use them', lang: 'TSX', note: 'useScreenTransitions gives calm versions when the phone asks for less motion: slides become a 150ms fade.',
        code: `const t = useScreenTransitions()

<Stack.Navigator screenOptions={t.push}>
  <Stack.Screen name="Invoices" component={Invoices} />
  <Stack.Screen name="Invoice" component={Invoice} />
  <Stack.Screen name="NewInvoice" component={NewInvoice} options={t.modal} />
  <Stack.Screen name="Filter" component={Filter} options={t.sheet} />
</Stack.Navigator>` },
      {
        title: 'Platforms',
        render: () => (
          <Stack gap={3}>
            <Row label="Native"><Text size="sm">react-native-screens runs the platform’s own animations. animationDuration applies on iOS only, and only to fades and bottom slides.</Text></Row>
            <Row label="Sheet"><Text size="sm">formSheet with detents needs react-native-screens 4.4 or later (Expo SDK 53+).</Text></Row>
          </Stack>
        ),
      },
    ],
    whenToUse: ['One preset per kind of screen, set once on the navigator.'],
  },
  {
    id: 'flashlist', group: 'Integrations', title: 'FlashList', icon: Rows3, file: 'src/components/List.tsx', imports: ['ListItem', 'ListSeparator', 'ListSkeleton', 'ListFooter'],
    description: 'For lists of thousands of rows, @shopify/flash-list recycles row views. The library’s row parts work inside it unchanged.',
    examples: [
      { title: 'Install', lang: 'Shell', note: 'Expo SDK 58 ships 2.3. FlashList 2 needs the New Architecture, which is the default from React Native 0.76.',
        code: `npx expo install @shopify/flash-list
# bare React Native
npm install @shopify/flash-list && npx pod-install` },
      { title: 'Rows in FlashList', lang: 'TSX',
        code: `import { FlashList } from '@shopify/flash-list'
import { ListItem, ListSeparator, ListFooter, ListSkeleton } from '@sarvika/drawingbook-react-native'

if (isLoading) return <ListSkeleton rows={8} />

<FlashList
  data={people}
  keyExtractor={(p) => p.id}
  renderItem={({ item }) => <ListItem title={item.name} subtitle={item.email} onPress={() => open(item)} />}
  ItemSeparatorComponent={ListSeparator}
  onEndReached={fetchNextPage}
  ListFooterComponent={<ListFooter loadingMore={isFetchingNextPage} hasMore={hasNextPage} />}
/>` },
      {
        title: 'When',
        render: () => (
          <Stack gap={3}>
            <Row label="List"><Text size="sm">Up to a few hundred rows, with states built in: loading, empty, error, refresh and paging.</Text></Row>
            <Row label="FlashList"><Text size="sm">Thousands of rows, or rows that are slow to draw. States are yours to add, as above.</Text></Row>
          </Stack>
        ),
      },
    ],
    dont: ['Keep state inside a row component: FlashList reuses the view for another item. Keep it in the data.'],
  },
  {
    id: 'notifications', group: 'Integrations', title: 'Local notifications', icon: BellRing, file: 'src/notifications/index.tsx', subpath: '/notifications',
    imports: ['setUpNotificationChannels', 'askNotificationPermission', 'NotificationToasts', 'useNotificationOpen'],
    description: 'Reminders and alerts the app schedules itself, through expo-notifications. The /notifications helpers do the parts every app writes: Android channels, asking at the right time, a toast while the app is open, and handling a tap.',
    examples: [
      { title: 'Install', lang: 'Shell', note: 'Expo SDK 58 ships expo-notifications 58.1. Bare React Native needs Expo modules once, then pod-install and a rebuild. Local notifications work in Expo Go; push does not.',
        code: `npx expo install expo-notifications
# bare React Native
npx install-expo-modules@latest && npm install expo-notifications` },
      { title: 'Ask when it makes sense', render: NotificationScreen, screen: { title: 'Notifications', back: 'Settings', height: 460 },
        tryHint: 'Turn on Visit reminders: the prompt shows once. Answer Don’t allow and try again: the app can only point to Settings.',
        code: `import { askNotificationPermission } from '@sarvika/drawingbook-react-native/notifications'
import { Linking } from 'react-native'

async function turnOnReminders() {
  const { status, canAskAgain } = await askNotificationPermission()
  if (status === 'granted' || status === 'provisional') return setReminders(true)
  if (!canAskAgain) showSettingsNotice(() => Linking.openSettings())
}` },
      { title: 'Set up once', lang: 'TSX', note: 'Channels first: Android 13+ shows the permission prompt only once a channel exists. NotificationToasts shows a notification that arrives while the app is open as a toast instead of a system banner.',
        code: `import { DEFAULT_CHANNELS, NotificationToasts, setUpNotificationChannels, useNotificationOpen } from '@sarvika/drawingbook-react-native/notifications'

setUpNotificationChannels([
  { id: 'reminders', name: 'Reminders', importance: 'high' },
  { id: 'updates', name: 'Updates', importance: 'low' },
], colors.accent)

function Root() {
  useNotificationOpen((data) => data.route && navigation.navigate(String(data.route)))
  return (
    <>
      <App />
      <Toaster />
      <NotificationToasts openLabel="View" onOpen={(n) => open(n.request.content.data)} />
    </>
  )
}` },
      { title: 'Schedule', lang: 'TSX', note: 'Scheduling stays with expo-notifications. On Android, name the channel.',
        code: `import * as Notifications from 'expo-notifications'

await Notifications.scheduleNotificationAsync({
  content: { title: 'Visit at 4:00 PM', body: 'Dr Mehta · room 12', data: { route: 'Visit/12' } },
  trigger: { type: Notifications.SchedulableTriggerInputTypes.DATE, date: visitAt - 15 * 60_000, channelId: 'reminders' },
})` },
      {
        title: 'Platforms',
        render: () => (
          <Stack gap={3}>
            <Row label="Android"><Text size="sm">8+: channels; each can be silenced in Settings. 13+: POST_NOTIFICATIONS is asked at runtime (expo-notifications adds it to the manifest). Exact times need the exact-alarm permission.</Text></Row>
            <Row label="iOS"><Text size="sm">Asked once; after a no, only Settings can change it. provisional: true sends quietly to the Notification Center without asking.</Text></Row>
            <Row label="Web"><Text size="sm">expo-notifications does not schedule on the web.</Text></Row>
            <Row label="doctor"><Text size="sm">Reports a missing channel, a missing permission request, the missing config plugin, and expo-notifications without Expo modules.</Text></Row>
          </Stack>
        ),
      },
    ],
    whenToUse: ['Reminders the person asked for: visits, tasks, timers.'],
    dont: ['Ask at first launch, before the person knows why.', 'Use one channel for everything: people turn off the whole app instead of the noisy part.'],
  },
  {
    id: 'push', group: 'Integrations', title: 'Push with FCM', icon: Send,
    description: 'Messages from your server through Firebase Cloud Messaging, with React Native Firebase. A guide: the library adds no push code, and doctor checks the setup.',
    examples: [
      { title: 'Install', lang: 'Shell', note: 'Both packages at the same version. Expo needs a development build: Expo Go has no Firebase.',
        code: `# Expo
npx expo install @react-native-firebase/app @react-native-firebase/messaging expo-build-properties
# bare React Native
npm install @react-native-firebase/app @react-native-firebase/messaging && npx pod-install` },
      { title: 'Expo: app.json', lang: 'JSON', file: 'app.json', note: 'The Firebase files come from the Firebase console (Project settings > Your apps).',
        code: `{
  "expo": {
    "android": { "googleServicesFile": "./google-services.json" },
    "ios": { "googleServicesFile": "./GoogleService-Info.plist" },
    "plugins": [
      "@react-native-firebase/app",
      "@react-native-firebase/messaging",
      ["expo-build-properties", { "ios": { "useFrameworks": "static" } }]
    ]
  }
}` },
      { title: 'Bare: native setup', note: 'Android: android/app/google-services.json and the google-services Gradle plugin. iOS: GoogleService-Info.plist in the app target; in Xcode add the Push Notifications capability and Background Modes > Remote notifications; upload an APNs key in the Firebase console. Android 13+ also needs this permission in the manifest:',
        lang: 'XML', file: 'android/app/src/main/AndroidManifest.xml',
        code: `<uses-permission android:name="android.permission.POST_NOTIFICATIONS" />` },
      { title: 'Token and messages', lang: 'TSX', note: 'With expo-notifications installed too, use askNotificationPermission and NotificationToasts from /notifications for the permission and the in-app toast.',
        code: `import { getMessaging, getToken, onMessage, onTokenRefresh, setBackgroundMessageHandler } from '@react-native-firebase/messaging'
import { toast } from '@sarvika/drawingbook-react-native'

const messaging = getMessaging()

// index.js, outside React: data messages while the app is in the background.
setBackgroundMessageHandler(messaging, async (message) => { await saveForLater(message.data) })

// After permission is granted:
const token = await getToken(messaging)
await api.registerDevice(token)
onTokenRefresh(messaging, (t) => api.registerDevice(t))

// While the app is open, FCM shows nothing on its own:
onMessage(messaging, (m) => toast(m.notification?.title ?? 'New message', { description: m.notification?.body }))` },
      {
        title: 'Platforms',
        render: () => (
          <Stack gap={3}>
            <Row label="iOS"><Text size="sm">Needs a paid Apple developer account and an APNs key uploaded to Firebase. Test push on a device.</Text></Row>
            <Row label="Android"><Text size="sm">13+: ask for POST_NOTIFICATIONS at runtime. Notification messages use the default channel unless the message names one.</Text></Row>
            <Row label="doctor"><Text size="sm">Checks matching Firebase versions, the Firebase files, the Expo plugins, the iOS capability and background mode, and the Android permission.</Text></Row>
          </Stack>
        ),
      },
    ],
    whenToUse: ['Messages that start on your server: a new chat message, an order update.'],
    dont: ['Send personal or health details in the notification text: it shows on the lock screen. Send an id and load the details in the app.'],
  },
]

export const GROUP_ICONS: Record<string, ComponentType<LucideProps>> = { 'Getting started': BookOpen, Setup: Terminal, Foundations: Boxes, Components: Component, Integrations: Plug }

export const pageCount = (group: string) => PAGES.filter((p) => p.group === group).length
