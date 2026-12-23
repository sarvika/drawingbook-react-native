# Fonts

Drawing Book uses Geist and Geist Mono. React Native picks a custom font by its family name, not by `fontWeight`, so
each weight is a family of its own: `geistFonts` holds the names, and `ThemeProvider` takes them once the files are loaded.
Until then, or without `fonts`, the components use the system font.

## Expo

```sh
npx expo install expo-font @expo-google-fonts/geist @expo-google-fonts/geist-mono
```

```tsx
import { useFonts, Geist_400Regular, Geist_500Medium, Geist_600SemiBold } from '@expo-google-fonts/geist'
import { GeistMono_400Regular, GeistMono_500Medium } from '@expo-google-fonts/geist-mono'
import { ThemeProvider, geistFonts } from '@sarvika/drawingbook-react-native'

const [loaded] = useFonts({ Geist_400Regular, Geist_500Medium, Geist_600SemiBold, GeistMono_400Regular, GeistMono_500Medium })

<ThemeProvider fonts={loaded ? geistFonts : {}}>…</ThemeProvider>
```

## Bare React Native

Add the five `.ttf` files (from the `geist` npm package or the Google Fonts download) to the app's assets, named after
the families in `geistFonts` (`Geist_400Regular.ttf`, `Geist_500Medium.ttf`, `Geist_600SemiBold.ttf`,
`GeistMono_400Regular.ttf`, `GeistMono_500Medium.ttf`), link them with `npx react-native-asset`, and pass
`fonts={geistFonts}`.
