# Drawing Book for React Native

The design system of [Drawing Book](https://github.com/sarvika/drawingbook) for React Native apps: the same tokens,
light and dark themes and component names as `@sarvika/drawingbook`, built on native elements (`View`, `Text`,
`Pressable`, `TextInput`) instead of HTML.

It has no native dependencies and does not need Expo: it works in Expo apps and in bare React Native apps (0.79 or
later, new architecture).

## Install

```sh
npm install @sarvika/drawingbook-react-native
```

Or let the command line create an app, or set up the one you have, with the theme, safe areas, navigation, gestures
and fonts:

```sh
npx @sarvika/drawingbook-react-native init my-app      # a new Expo app (--bare for React Native without Expo)
npx @sarvika/drawingbook-react-native add              # in an app you have; shows its plan first
npx @sarvika/drawingbook-react-native doctor           # checks versions, Babel, pods and duplicate copies
```

It installs versions tested together (`npx @sarvika/drawingbook-react-native compat`), never overwrites your files and
prints what it leaves to you. [docs/cli.md](docs/cli.md) has the details.

## Set up

Put `ThemeProvider` at the root of the app, and `Toaster` once inside it:

```tsx
import { ThemeProvider, Toaster, geistFonts } from '@sarvika/drawingbook-react-native'

export default function App() {
  const fontsLoaded = useGeist() // see docs/fonts.md
  return (
    <ThemeProvider mode="system" fonts={fontsLoaded ? geistFonts : {}}>
      <Navigation />
      <Toaster />
    </ThemeProvider>
  )
}
```

`mode` is `system` (follows the phone), `light` or `dark`; `useTheme().setMode` changes it. Without `fonts` the
components use the system font. [docs/fonts.md](docs/fonts.md) shows how to load Geist.

## Components

| Component | What it is |
| --- | --- |
| `Text`, `Heading` | Text on the type scale: `size`, `tone` (color by job), `weight`, `mono`, `tabular`, `truncate`. A Text inside a Text keeps what it leaves out. |
| `Stack` | A row or column with a `gap` in steps of 4px. |
| `Surface`, `Card` | A box with a fill, corner and shadow from the tokens; a card with a title, note, actions and footer. |
| `Button`, `IconButton` | `primary`, `secondary`, `accent`, `ghost`, `danger`, `danger-solid`; sizes `sm`, `md`, `lg`; `loading`, `icon`, `block`. |
| `Badge` | A state in a small pill: tones `gray`, `green`, `amber`, `red`, `indigo`; `outline`, `soft`, `solid`. |
| `Field`, `Input` | A label, the control, then the error or the hint. Input has the field look, the accent ring when focused and a red edge when invalid. |
| `Select` | A field that opens its options in a bottom sheet, with a search box on long lists. |
| `Checkbox`, `Switch` | A tick and an on-off switch, toggled from their label too. |
| `Segmented` | A few options of one view, with a sliding thumb. |
| `Modal`, `BottomSheet` | A dialog for a decision; a sheet from the bottom edge for choices, details or a short form (drag down to close). |
| `toast`, `Toaster` | `toast('Saved')`, `toast.success(...)`, `toast.error(...)`, with an optional action such as Undo. |
| `Skeleton`, `Empty` | A pulsing block while data loads; the empty state with a tinted circle, a title and one action. |
| `Screen`, `FormSection`, `KeyboardAware` | A screen with safe areas and the keyboard handled; groups of form fields. |
| `List`, `SectionedList`, `ListItem`, `ListGroup` | FlatList and SectionList with the library's rows and the loading, empty, error, refresh and paging states. |
| `MessageList`, `MessageBubble`, `Composer` | A chat: messages grouped by day and author, delivery states, and a field that grows. |
| `MultiSelect`, `Autocomplete`, `Chip`, `Slider`, `RangeSlider` | More inputs: many options in a sheet, suggestions as you type, filter chips, one value or a range on a track. |
| `Avatar`, `AvatarStack`, `Image`, `Icon`, `IconMark` | People, photos with a loading and failed state, and icons sized and coloured by the tokens. |
| `Progress`, `Notice`, `confirmDialog` | A progress bar, a message in the page, and a yes-or-no question as a promise. |
| `Calendar`, `RangeCalendar`, `DateInput`, `DateRangeField`, `TimeInput`, `DateTimeInput` | Days and times as `yyyy-MM-dd` and `HH:mm` strings, picked in a sheet; 12- or 24-hour. |
| `Swiper` | Pages side by side, one at a time, with dots and optional autoplay. |
| `screenTransitions`, `useScreenTransitions` | Presets for React Navigation's native stack, calmer when the phone asks for less motion. |

Everything follows the phone's "reduce motion" setting and names itself for screen readers (roles, states and labels).

The props follow the web components where the job is the same, so `variant`, `tone`, `size`, `label`, `hint` and
`error` mean the same thing on both. What only makes sense with a mouse and a keyboard (data tables, the command
palette, keyboard shortcuts, hover cards) is not here.

## Optional integrations

These import paths need a native package the core does not; import from one only when the app has it installed.

| Import path | Needs | What it is |
| --- | --- | --- |
| `@sarvika/drawingbook-react-native/keyboard` | react-native-keyboard-controller | `KeyboardAware` that moves frame by frame with the keyboard. |
| `@sarvika/drawingbook-react-native/gestures` | react-native-gesture-handler 2.24+ and Reanimated | `SwipeRow`: swipe actions on list rows, also offered to screen readers. |
| `@sarvika/drawingbook-react-native/blur` | expo-blur 55+ | `BlurSurface`, `BlurTarget`: frosted bars and panels. |
| `@sarvika/drawingbook-react-native/notifications` | expo-notifications | Android channels, asking for permission, a toast while the app is open, handling a tap. |

The docs site has guides for FlashList, react-native-pager-view and push with Firebase Cloud Messaging.

## Tokens

`src/theme/tokens.generated.ts` is written from the `dist/tokens.css` of the installed `@sarvika/drawingbook`, so the web
and native colors cannot drift apart. To take up a new version of the tokens:

```sh
npm install -D @sarvika/drawingbook@<version>
npm run tokens
```

`npm test` fails when the file is not current with the installed version (`npm run tokens:check`).

Colors are read through `useTheme().colors` by name (`canvas`, `surface`, `ink`, `muted`, `accent`, `ok`, `bad` …), so a
screen of the app follows the theme too:

```tsx
const { colors } = useTheme()
<View style={{ backgroundColor: colors.canvas }} />
```

## Demo

`example/` is an Expo app that shows every component in light and dark:

```sh
npm install
cd example && npm install
npx expo start          # Expo Go on a phone, or press w for the web
```

## Develop

```sh
npm run typecheck       # the library and the CLI
npm test                # the components (Jest) and the CLI (node --test)
npm run build           # dist/ for publishing
```

`cli/compat.json` holds the tested versions. Each row is the set an Expo SDK ships in its `bundledNativeModules.json`;
add a row when a new SDK comes out.
