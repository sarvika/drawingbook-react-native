import { ScrollView, View } from 'react-native'
import { Stethoscope, Table2, Terminal, Wrench } from 'lucide-react-native'
import { Stack, Text, radius, useTheme } from '@sarvika/drawingbook-react-native'
import compat from '../../../cli/compat.json'
import { Row } from './parts'
import type { PageDef } from './pages'

const CLI = 'npx @sarvika/drawingbook-react-native'

type CompatRow = { expoSdk: number; reactNative: string; react: string; packages: Record<string, string> }
const ROWS = compat.rows as Record<string, CompatRow>
const KEYS = Object.keys(ROWS)
const PACKAGES = [...new Set(KEYS.flatMap((k) => Object.keys(ROWS[k]!.packages)))]

/** The tested versions, a column a React Native release. Scrolls sideways on a phone. */
function CompatTable() {
  const { colors } = useTheme()
  const first = 258
  const col = 80
  const lines: [string, string[]][] = [
    ['React Native', KEYS.map((k) => ROWS[k]!.reactNative)],
    ['Expo SDK', KEYS.map((k) => String(ROWS[k]!.expoSdk))],
    ['react', KEYS.map((k) => ROWS[k]!.react)],
    ...PACKAGES.map((p): [string, string[]] => [p, KEYS.map((k) => ROWS[k]!.packages[p] ?? '—')]),
  ]
  return (
    <View style={{ borderRadius: radius.float, borderWidth: 1, borderColor: colors.line, overflow: 'hidden', backgroundColor: colors.surface }}>
      <ScrollView horizontal showsHorizontalScrollIndicator={false}>
        <View>
          {lines.map(([name, cells], i) => (
            <View key={name} style={{ flexDirection: 'row', alignItems: 'center', minHeight: 40, borderTopWidth: i ? 1 : 0, borderTopColor: colors.lineSoft, backgroundColor: i === 0 ? colors.panel : undefined }}>
              <Text size="xs" mono weight={i === 0 ? 'semibold' : 'regular'} tone={i === 0 ? 'ink' : 'ink-2'} numberOfLines={1} style={{ width: first, paddingHorizontal: 12 }}>{name}</Text>
              {cells.map((c, j) => (
                <Text key={j} size="xs" mono tabular weight={i === 0 ? 'semibold' : 'regular'} tone={c === '—' ? 'faint' : i === 0 ? 'ink' : 'muted'} style={{ width: col, paddingRight: 10 }}>{c}</Text>
              ))}
            </View>
          ))}
        </View>
      </ScrollView>
    </View>
  )
}

function Platforms({ items }: { items: [string, string][] }) {
  return (
    <Stack gap={3}>
      {items.map(([label, text]) => <Row key={label} label={label}><Text size="sm">{text}</Text></Row>)}
    </Stack>
  )
}

export const SETUP_PAGES: PageDef[] = [
  {
    id: 'cli', group: 'Setup', title: 'Command line', icon: Terminal, file: 'cli/index.mjs',
    description: 'Create an app set up with Drawing Book, or add it to an app you have. The CLI shows its plan first and never overwrites your files.',
    examples: [
      { title: 'Create an app', note: 'Expo by default. A bare app is created on the newest React Native release in the tested matrix.', lang: 'Shell',
        code: `${CLI} init my-app\n\n# Bare React Native, with a keyboard-aware setup\n${CLI} init MyApp --bare --keyboard` },
      { title: 'Add to an app you have', note: 'Run it in the app folder. Name the features to set up exactly those; with none, a terminal asks for each.', lang: 'Shell',
        code: `${CLI} add\n\n# Exactly these features, without questions\n${CLI} add nav gestures --yes\n\n# See the plan, the commands and every file; change nothing\n${CLI} add nav --dry-run` },
      {
        title: 'Features',
        render: () => (
          <Platforms items={[
            ['always', 'Drawing Book and react-native-safe-area-context.'],
            ['nav', 'React Navigation with a native stack (@react-navigation/native, native-stack, react-native-screens). Skipped in Expo Router apps.'],
            ['gestures', 'react-native-gesture-handler and react-native-reanimated (and react-native-worklets from Reanimated 4).'],
            ['keyboard', 'react-native-keyboard-controller, for forms and chat. Brings gestures with it, since it runs on Reanimated.'],
            ['fonts', 'Geist with expo-font on Expo. On a bare app it is a manual step (link the font files).'],
          ]} />
        ),
      },
      {
        title: 'What it changes',
        render: () => (
          <Platforms items={[
            ['Packages', 'Expo apps: npx expo install picks the versions for the SDK. Bare apps: the versions of the tested matrix for the app\'s React Native. Installed packages are left as they are.'],
            ['New files', 'src/drawingbook/Providers, src/screens/WelcomeScreen and, with nav, src/navigation/RootNavigator.'],
            ['Your files', 'Never overwritten. A file the CLI wrote earlier and nobody changed is updated, with a backup next to it.'],
            ['Root', 'A new app\'s App.tsx is replaced (backup kept). In an app you have, the CLI prints the lines to add.'],
            ['Babel', 'Bare apps with gestures get the worklets plugin added last. A config it cannot read safely becomes a manual step.'],
            ['Failure', 'Packages install first. If an install fails, no file is changed.'],
          ]} />
        ),
      },
      { title: 'Options', lang: 'Output',
        code: `--expo, --bare     The kind of app init creates (default: Expo)
--dry-run          Show the plan, the commands and the files; do nothing
-y, --yes          Accept the defaults and the plan without asking
--skip-install     Write the files but do not install packages
--latest           Allow the newest versions when React Native is not in the matrix
--from <spec>      Install the library from a version, a tarball or a git URL
--cwd <dir>        Run in another folder` },
    ],
    whenToUse: [
      'Starting a new app: init gives a running screen with the theme, safe areas and navigation in one step.',
      'Adding Drawing Book to an app you have: add installs what is missing and prints what to change by hand.',
      'To set up by hand instead, see About (install and set up) and Native setup.',
    ],
  },
  {
    id: 'compatibility', group: 'Setup', title: 'Compatibility', icon: Table2, file: 'cli/compat.json',
    description: 'The native packages tested together, by React Native release. The CLI installs these versions in bare apps and checks them with doctor.',
    examples: [
      { title: 'Tested versions', note: 'Each column is the set an Expo SDK ships and tests together. React Navigation 7 (^7.5.5, native-stack ^7.22.0) works with every column.',
        render: CompatTable },
      { title: 'In the terminal', lang: 'Shell', code: `${CLI} compat` },
      {
        title: 'Expo and bare apps',
        render: () => (
          <Platforms items={[
            ['Expo Go', 'Drawing Book itself has no native code and runs in Expo Go. So do safe areas, screens, Gesture Handler and Reanimated.'],
            ['Dev build', 'If Expo Go reports a missing native module (for example after adding Keyboard Controller), use a development build: npx expo run:android or run:ios.'],
            ['Bare', 'Every native package needs pod install on iOS and a rebuild. See Native setup.'],
            ['Library', `Drawing Book needs react ${compat.library.react} and react-native ${compat.library['react-native']}.`],
            ['Not listed', 'A React Native release outside the matrix stops add on a bare app. Pass --latest to install the newest versions and check them yourself.'],
          ]} />
        ),
      },
    ],
  },
  {
    id: 'doctor', group: 'Setup', title: 'Doctor', icon: Stethoscope, file: 'cli/lib/doctor.mjs',
    description: 'Checks an app\'s setup and says how to fix what it finds. It reads only and changes nothing.',
    examples: [
      { title: 'Run it', note: 'In the app folder. It exits with 1 when it finds an error, so it can run in CI.', lang: 'Shell',
        code: `${CLI} doctor\n\n# For CI or scripts\n${CLI} doctor --json` },
      { title: 'What it prints', note: 'A bare app just set up on Linux, where there are no iOS pods yet.', lang: 'Output',
        code: `· React Native (bare) — React Native 0.88.2 · React 19.3.0 · npm · TypeScript
✓ Drawing Book 0.1.0
✓ React Native 0.88 is in the tested matrix — the set of Expo SDK 58
✓ Babel: 'react-native-worklets/plugin' is set
✓ Gesture Handler has a root view
! iOS pods are not installed
    cd ios && pod install
✓ New Architecture: on — always on from React Native 0.82

No errors, 1 to look at.` },
      {
        title: 'What it checks',
        render: () => (
          <Platforms items={[
            ['Versions', 'React Native and React against what Drawing Book needs, and each native package against the tested matrix.'],
            ['Peers', 'Every installed package\'s own peer ranges, such as Reanimated 4.8 asking for react-native-worklets 0.14.x.'],
            ['Copies', 'A second copy of react or react-native inside another package, which breaks hooks and native modules.'],
            ['Babel', 'The worklets plugin in a bare app with Reanimated. Expo\'s preset adds it on its own.'],
            ['Root view', 'A GestureHandlerRootView in the app\'s source when Gesture Handler is installed.'],
            ['Pods', 'Podfile.lock lists every native package (bare iOS).'],
            ['New Arch.', 'On, where Reanimated 4 needs it. Always on from React Native 0.82.'],
            ['Notifications', 'With expo-notifications: Expo modules, an Android channel, a permission request and the config plugin. With Firebase messaging: matching versions, the Firebase files, the iOS push capability and background mode, and POST_NOTIFICATIONS on Android. Notifee is flagged as unmaintained.'],
          ]} />
        ),
      },
    ],
  },
  {
    id: 'native-setup', group: 'Setup', title: 'Native setup', icon: Wrench,
    description: 'The steps the CLI leaves to you, and the fixes for what goes wrong most often.',
    examples: [
      { title: 'iOS pods', note: 'Bare apps, after any native package is added or updated.', lang: 'Shell',
        code: 'cd ios && pod install\n\n# With the Gemfile of the React Native template\nbundle exec pod install' },
      { title: 'Babel plugin', note: 'Bare apps with Reanimated. It must be the last plugin. Reanimated 3 (React Native 0.79) uses react-native-reanimated/plugin.',
        lang: 'TSX', file: 'babel.config.js',
        code: `module.exports = {
  presets: ['module:@react-native/babel-preset'],
  plugins: ['react-native-worklets/plugin'],
}` },
      { title: 'Root providers', note: 'What the CLI writes to src/drawingbook/Providers. Gestures need the root view; safe areas need the provider.',
        lang: 'TSX', file: 'Providers.tsx',
        code: `import type { ReactNode } from 'react'
import { GestureHandlerRootView } from 'react-native-gesture-handler'
import { SafeAreaProvider } from 'react-native-safe-area-context'
import { ThemeProvider, Toaster } from '@sarvika/drawingbook-react-native'

export function Providers({ children }: { children: ReactNode }) {
  return (
    <GestureHandlerRootView style={{ flex: 1 }}>
      <SafeAreaProvider>
        <ThemeProvider>
          {children}
          <Toaster />
        </ThemeProvider>
      </SafeAreaProvider>
    </GestureHandlerRootView>
  )
}` },
      { title: 'Rebuild', note: 'After native packages change, a reload is not enough.', lang: 'Shell',
        code: '# Bare\nnpx react-native run-android\nnpx react-native run-ios\n\n# Expo with native folders, or a development build\nnpx expo run:android\nnpx expo run:ios\n\n# Expo Go: restart Metro with a clear cache\nnpx expo start -c' },
      {
        title: 'Troubleshooting',
        render: () => (
          <Platforms items={[
            ['Worklets', 'An error about worklets or the Babel plugin at startup: add the plugin, then restart Metro with npx react-native start --reset-cache.'],
            ['Native module', 'A native module (such as RNGestureHandlerModule) could not be found: pod install and rebuild. In Expo Go, use a development build.'],
            ['Hooks', '"Invalid hook call": two copies of React. Run doctor; dedupe or make react a peer of the package that brought it.'],
            ['Gestures', 'Swipes do nothing: the app root is not inside GestureHandlerRootView.'],
            ['Fonts', 'The system font shows: on Expo, Geist loads after a moment; on bare, link the files (docs/fonts.md) and pass fonts={geistFonts}.'],
          ]} />
        ),
      },
    ],
  },
]
