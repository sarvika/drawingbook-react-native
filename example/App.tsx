import { useWindowDimensions } from 'react-native'
import { SafeAreaProvider } from 'react-native-safe-area-context'
import { useFonts, Geist_400Regular, Geist_500Medium, Geist_600SemiBold } from '@expo-google-fonts/geist'
import { GeistMono_400Regular, GeistMono_500Medium } from '@expo-google-fonts/geist-mono'
import { ThemeProvider, Toaster, geistFonts } from '@sarvika/drawingbook-react-native'
import { Site } from './src/site/Site'

export default function App() {
  // A phone-width window keeps toasts across the top, under the header; a wide one puts them in the bottom-right corner.
  const wide = useWindowDimensions().width >= 768
  const [loaded] = useFonts({ Geist_400Regular, Geist_500Medium, Geist_600SemiBold, GeistMono_400Regular, GeistMono_500Medium })
  return (
    <SafeAreaProvider>
      <ThemeProvider fonts={loaded ? geistFonts : {}}>
        <Site />
        <Toaster placement={wide ? 'bottom-end' : 'top'} offset={wide ? 24 : 68} inset={wide ? 24 : 12} />
      </ThemeProvider>
    </SafeAreaProvider>
  )
}
