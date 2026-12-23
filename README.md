<p align="center">
  <a href="https://sarvika.github.io/drawingbook-react-native/">
    <img src=".github/banner/banner.png" alt="Drawing Book for React Native: components, design tokens and design guidance for React Native apps" width="100%" />
  </a>
</p>

<p align="center">
  <a href="https://www.npmjs.com/package/@sarvika/drawingbook-react-native"><img src="https://img.shields.io/npm/v/@sarvika/drawingbook-react-native?color=6040E0&label=npm" alt="npm version" /></a>
  <img src="https://img.shields.io/badge/React_Native-0.79+-131316" alt="React Native 0.79+" />
  <img src="https://img.shields.io/badge/Expo-SDK_53+-131316" alt="Expo SDK 53+" />
  <img src="https://img.shields.io/badge/React-19-131316" alt="React 19" />
  <a href="LICENSE"><img src="https://img.shields.io/badge/license-MIT-131316" alt="MIT license" /></a>
</p>

<p align="center">
  <a href="https://sarvika.github.io/drawingbook-react-native/"><b>Docs site</b></a> ·
  <a href="docs/cli.md"><b>CLI</b></a> ·
  <a href="https://www.npmjs.com/package/@sarvika/drawingbook-react-native"><b>npm</b></a> ·
  <a href="https://github.com/sarvika/drawingbook"><b>Web package</b></a>
</p>

# @sarvika/drawingbook-react-native

The Drawing Book design system for React Native apps on iOS and Android: the same design tokens, light and dark themes
and component names as the web package [`@sarvika/drawingbook`](https://github.com/sarvika/drawingbook), built on
native elements (`View`, `Text`, `Pressable`, `TextInput`) instead of HTML.

- **Docs site:** [sarvika.github.io/drawingbook-react-native](https://sarvika.github.io/drawingbook-react-native/)
  shows every component running in a phone frame, with its code, props, platform notes and when to use it.
- **No runtime dependencies:** the core works in Expo apps and in bare React Native apps (0.79 or later, New
  Architecture). Parts that need a native package are behind their own import paths.
- **CLI:** creates an app or sets up the one you have, and checks it with `doctor` ([docs/cli.md](docs/cli.md)).

## Quick start

```sh
npm install @sarvika/drawingbook-react-native
```

Requires React 19 and React Native 0.79 or later.

```tsx
import { Badge, Button, Card, ConfirmHost, Screen, ThemeProvider, Toaster } from '@sarvika/drawingbook-react-native'

export default function App() {
  return (
    <ThemeProvider mode="system">
      <Screen>
        <Card title="Order 1042">
          <Badge tone="green">Active</Badge>
          <Button variant="primary">New order</Button>
        </Card>
      </Screen>
      <Toaster />
      <ConfirmHost />
    </ThemeProvider>
  )
}
```

Or let the command line do the setup (theme, safe areas, navigation, gestures and fonts), with versions tested together:

```sh
npx @sarvika/drawingbook-react-native init my-app      # a new Expo app (--bare for React Native without Expo)
npx @sarvika/drawingbook-react-native add              # in an app you have; shows its plan first
npx @sarvika/drawingbook-react-native doctor           # checks versions, Babel, pods, duplicate copies, notifications
```

The tokens name the fonts Geist and Geist Mono. The package does not include the font files; the app loads them
([docs/fonts.md](docs/fonts.md)). Without them, the components use the system font.

## Components

| Topic | Parts |
|---|---|
| Actions | `Button`, `IconButton` |
| Form inputs | `Field`, `Input`, `Select`, `MultiSelect`, `Autocomplete`, `Slider`, `RangeSlider`, `Checkbox`, `Switch`, `Segmented` |
| Date and time | `Calendar`, `RangeCalendar`, `DateInput`, `DateRangeField`, `TimeInput`, `DateTimeInput`, date helpers |
| Display | `Avatar`, `AvatarStack`, `Image`, `Icon`, `IconMark`, `Swiper` |
| Labels | `Badge`, `Chip` |
| Feedback | `toast`, `Progress`, `Notice`, `Skeleton`, `Empty` |
| Dialogs and panels | `Modal`, `BottomSheet`, `confirmDialog` |
| Layout | `Screen`, `Stack`, `Surface`, `Card`, `FormSection`, `KeyboardAware` |
| Lists | `List`, `SectionedList`, `ListItem`, `ListGroup` |
| Chat | `MessageList`, `MessageBubble`, `Composer`, `TypingIndicator` |
| Navigation | `NavList`, `NavSection`, `NavItem`, `screenTransitions` for React Navigation's native stack |

Every component follows the phone's "reduce motion" setting and names itself for screen readers (roles, states and
labels). The props follow the web components where the job is the same, so `variant`, `tone`, `size`, `label`, `hint`
and `error` mean the same thing on both. What only makes sense with a mouse and a keyboard (data tables, the command
palette, keyboard shortcuts, hover cards) stays in the web package.

## Theme

`ThemeProvider` sets the theme for everything inside it. `mode` is `system` (follows the phone), `light` or `dark`;
`useTheme().setMode` changes it. Screens of the app read the same colors by name:

```tsx
const { colors, scheme } = useTheme()
<View style={{ backgroundColor: colors.canvas }} />
```

`src/theme/tokens.generated.ts` is written from the `dist/tokens.css` of `@sarvika/drawingbook`, so the web and native
colors cannot drift apart. To take up a new version of the tokens:

```sh
npm install -D @sarvika/drawingbook@<version>
npm run tokens
```

`npm test` fails when the file is not current with the installed version (`npm run tokens:check`).

## Hosts

Some components show messages and dialogs through a host rendered once near the root, inside `ThemeProvider`:

```tsx
import { ConfirmHost, Toaster } from '@sarvika/drawingbook-react-native'

<ThemeProvider>
  <App />
  <Toaster />
  <ConfirmHost />
</ThemeProvider>
```

## Entry points

| Import | Contents | Needs |
|---|---|---|
| `@sarvika/drawingbook-react-native` | Components, hooks, tokens and helpers | Nothing more |
| `@sarvika/drawingbook-react-native/keyboard` | `KeyboardAware` that moves frame by frame with the keyboard | react-native-keyboard-controller |
| `@sarvika/drawingbook-react-native/gestures` | `SwipeRow`: swipe actions on list rows, also offered to screen readers | react-native-gesture-handler 2.24+ and Reanimated |
| `@sarvika/drawingbook-react-native/blur` | `BlurSurface`, `BlurTarget`: frosted bars and panels | expo-blur 55+ |
| `@sarvika/drawingbook-react-native/notifications` | Android channels, asking for permission, a toast while the app is open, handling a tap | expo-notifications |

The native packages are optional peer dependencies: an app installs only those of the paths it imports. The docs site
also has guides for FlashList, react-native-pager-view and push with Firebase Cloud Messaging.

## Development

```sh
npm install
npm run typecheck   # the library and the CLI
npm test            # the components (Jest) and the CLI (node --test)
npm run build       # dist/: JavaScript and type declarations
```

`example/` is the docs site, an Expo app that uses the library's source from this repository:

```sh
cd example && npm install
npx expo start      # press w for the web, or open it in Expo Go on a phone
```

`cli/compat.json` holds the versions tested together. Each row is the set an Expo SDK ships in its
`bundledNativeModules.json`; add a row when a new SDK comes out.

## Docs site

The `Deploy docs to GitHub Pages` workflow (`.github/workflows/pages.yml`) runs on every push to `main`: it tests the
library, builds `example/` for the web and publishes it to
[sarvika.github.io/drawingbook-react-native](https://sarvika.github.io/drawingbook-react-native/).

## Release

Pushing a version tag publishes the package to npm. The tag must match the version in `package.json`:

```sh
npm version 0.1.1
git push origin main --follow-tags
```

The `Publish package` workflow (`.github/workflows/publish.yml`) runs the type check, tests and build, then publishes. A
prerelease version such as `0.2.0-beta.1` is published under the `next` dist-tag; other versions under `latest`.

The workflow authenticates with npm trusted publishing, so the repository holds no npm token. The package settings on
npmjs.com (Settings, Trusted publishing) list GitHub Actions, the repository `sarvika/drawingbook-react-native` and the
workflow file `publish.yml`. npm allows that only for a package that exists, so the first version is published by hand
(`npm publish`) by someone with publish rights to `@sarvika`.

## Banner

`.github/banner/banner.html` is the source of `banner.png` (this README) and `social-preview.png` (the repository's
social preview, 1280×640). `.github/banner/render.sh` renders both with headless Chrome.

## License

[MIT](LICENSE)
