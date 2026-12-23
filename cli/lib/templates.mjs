// @ts-check
/**
 * The files `init` and `add` write into an app. Each is written for TypeScript or JavaScript, with only the providers
 * the chosen features need.
 */

export const LIBRARY = '@sarvika/drawingbook-react-native'

/**
 * @typedef {object} TemplateOptions
 * @property {boolean} ts
 * @property {boolean} nav  React Navigation's native stack.
 * @property {boolean} gestures  Gesture Handler (and Reanimated).
 * @property {boolean} keyboard  Keyboard Controller.
 * @property {boolean} fonts  Load Geist with expo-font.
 */

/** @param {string[]} lines */
const join = (lines) => lines.join('\n') + '\n'

/**
 * Wraps a body in providers, outermost first, indented two spaces a level.
 * @param {{ open: string, close: string }[]} layers
 * @param {string[]} body
 * @param {number} indent
 */
function nest(layers, body, indent) {
  const pad = (/** @type {number} */ n) => ' '.repeat(n)
  /** @type {string[]} */
  const out = []
  layers.forEach((l, i) => out.push(pad(indent + i * 2) + l.open))
  const inner = indent + layers.length * 2
  for (const line of body) out.push(pad(inner) + line)
  for (let i = layers.length - 1; i >= 0; i--) out.push(pad(indent + i * 2) + /** @type {{ close: string }} */ (layers[i]).close)
  return out
}

/** @param {TemplateOptions} o */
export function providers(o) {
  /** @type {string[]} */
  const imports = []
  if (o.ts) imports.push(`import type { ReactNode } from 'react'`)
  if (o.fonts) {
    imports.push(`import { useFonts, Geist_400Regular, Geist_500Medium, Geist_600SemiBold } from '@expo-google-fonts/geist'`)
    imports.push(`import { GeistMono_400Regular, GeistMono_500Medium } from '@expo-google-fonts/geist-mono'`)
  }
  if (o.gestures) imports.push(`import { GestureHandlerRootView } from 'react-native-gesture-handler'`)
  if (o.keyboard) imports.push(`import { KeyboardProvider } from 'react-native-keyboard-controller'`)
  imports.push(`import { SafeAreaProvider, useSafeAreaInsets } from 'react-native-safe-area-context'`)
  imports.push(`import { InsetsProvider, ThemeProvider, Toaster${o.fonts ? ', geistFonts' : ''} } from '${LIBRARY}'`)

  /** @type {{ open: string, close: string }[]} */
  const layers = []
  if (o.gestures) layers.push({ open: '<GestureHandlerRootView style={{ flex: 1 }}>', close: '</GestureHandlerRootView>' })
  layers.push({ open: '<SafeAreaProvider>', close: '</SafeAreaProvider>' })
  layers.push({ open: '<Insets>', close: '</Insets>' })
  if (o.keyboard) layers.push({ open: '<KeyboardProvider>', close: '</KeyboardProvider>' })
  layers.push({ open: o.fonts ? '<ThemeProvider fonts={loaded ? geistFonts : SYSTEM}>' : '<ThemeProvider>', close: '</ThemeProvider>' })

  const what = [o.gestures && 'gestures', 'safe areas', o.keyboard && 'the keyboard'].filter(Boolean).join(', ')
  return join([
    ...imports,
    '',
    ...(o.fonts ? ['/** The system font, until Geist has loaded. */', 'const SYSTEM = {}', ''] : []),
    `/** The app's root: ${what}, then the Drawing Book theme (light, dark or the phone's setting) and the toaster. */`,
    `export function Providers({ children }${o.ts ? ': { children: ReactNode }' : ''}) {`,
    ...(o.fonts
      ? ['  const [loaded] = useFonts({ Geist_400Regular, Geist_500Medium, Geist_600SemiBold, GeistMono_400Regular, GeistMono_500Medium })']
      : []),
    '  return (',
    ...nest(layers, ['{children}', '<Toaster />'], 4),
    '  )',
    '}',
    '',
    "/** Gives Drawing Book's Screen the safe-area insets (notch, home indicator). */",
    `function Insets({ children }${o.ts ? ': { children: ReactNode }' : ''}) {`,
    '  return <InsetsProvider insets={useSafeAreaInsets()}>{children}</InsetsProvider>',
    '}',
  ])
}

/** @param {TemplateOptions} o */
export function welcome(o) {
  return join([
    `import { Badge, Button, Card, Heading, Screen, Stack, Text, toast, useTheme } from '${LIBRARY}'`,
    '',
    '/** A first screen built from Drawing Book components. Replace it with your own. */',
    'export function WelcomeScreen() {',
    '  const { scheme, setMode } = useTheme()',
    '  return (',
    '    <Screen scroll>',
    '      <Stack gap={1}>',
    '        <Heading level={1}>Welcome</Heading>',
    '        <Text tone="muted">This screen is in src/screens/WelcomeScreen. Edit it, or add your own next to it.</Text>',
    '      </Stack>',
    '      <Card',
    '        title="Your app is set up"',
    `        note="${o.fonts ? 'Theme, fonts and safe areas' : 'Theme and safe areas'} come from src/drawingbook/Providers."`,
    '        actions={<Badge tone="green">Ready</Badge>}',
    '        footer={',
    '          <Stack direction="row" gap={2} justify="flex-end">',
    `            <Button variant="ghost" onPress={() => setMode(scheme === 'dark' ? 'light' : 'dark')}>`,
    `              {scheme === 'dark' ? 'Light theme' : 'Dark theme'}`,
    '            </Button>',
    `            <Button variant="primary" onPress={() => toast.success('It works')}>`,
    '              Show a toast',
    '            </Button>',
    '          </Stack>',
    '        }',
    '      >',
    '        <Text>',
    '          Every component takes its colors, type and spacing from the theme, so it follows light and dark on its own.',
    '        </Text>',
    '      </Card>',
    '    </Screen>',
    '  )',
    '}',
  ])
}

/** @param {TemplateOptions} o */
export function navigator(o) {
  return join([
    `import { DarkTheme, DefaultTheme, NavigationContainer } from '@react-navigation/native'`,
    `import { createNativeStackNavigator } from '@react-navigation/native-stack'`,
    `import { useTheme } from '${LIBRARY}'`,
    `import { WelcomeScreen } from '../screens/WelcomeScreen'`,
    '',
    ...(o.ts
      ? [
          '/** The screens of the stack and the params each takes. */',
          'export type RootStackParamList = {',
          '  Welcome: undefined',
          '}',
          '',
          'const RootStack = createNativeStackNavigator<RootStackParamList>()',
        ]
      : ['const RootStack = createNativeStackNavigator()']),
    '',
    '/** The app\'s screens in a native stack, with the navigation colors taken from the Drawing Book theme. */',
    'export function RootNavigator() {',
    '  const { scheme, colors } = useTheme()',
    `  const base = scheme === 'dark' ? DarkTheme : DefaultTheme`,
    '  const theme = {',
    '    ...base,',
    '    colors: { ...base.colors, primary: colors.accent, background: colors.canvas, card: colors.surface, text: colors.ink, border: colors.line },',
    '  }',
    '  return (',
    '    <NavigationContainer theme={theme}>',
    '      <RootStack.Navigator>',
    '        <RootStack.Screen name="Welcome" component={WelcomeScreen} options={{ headerShown: false }} />',
    '      </RootStack.Navigator>',
    '    </NavigationContainer>',
    '  )',
    '}',
  ])
}

/**
 * The root component of a new app.
 * @param {TemplateOptions & { providersImport: string, screenImport: string }} o
 */
export function app(o) {
  return join([
    `import { Providers } from '${o.providersImport}'`,
    o.nav ? `import { RootNavigator } from '${o.screenImport}'` : `import { WelcomeScreen } from '${o.screenImport}'`,
    '',
    'export default function App() {',
    '  return (',
    '    <Providers>',
    o.nav ? '      <RootNavigator />' : '      <WelcomeScreen />',
    '    </Providers>',
    '  )',
    '}',
  ])
}

/**
 * What to change by hand in an app that already has a root component.
 * @param {{ router: boolean, nav: boolean, providersImport: string, navigatorImport: string }} o
 */
export function wrapSnippet(o) {
  if (o.router) {
    return [
      `import { Stack } from 'expo-router'`,
      `import { Providers } from '${o.providersImport}'`,
      '',
      'export default function RootLayout() {',
      '  return (',
      '    <Providers>',
      '      <Stack />',
      '    </Providers>',
      '  )',
      '}',
    ].join('\n')
  }
  return [
    `import { Providers } from '${o.providersImport}'`,
    o.nav ? `import { RootNavigator } from '${o.navigatorImport}'` : '',
    '',
    '// Wrap what your root component returns:',
    '<Providers>',
    o.nav ? '  <RootNavigator />' : '  {/* your app */}',
    '</Providers>',
  ]
    .filter((l, i, all) => !(l === '' && all[i - 1] === ''))
    .join('\n')
}
