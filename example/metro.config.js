// The demo uses the library's source from the folder above, with this app's React and React Native only.
const path = require('path')
const { getDefaultConfig } = require('expo/metro-config')

const projectRoot = __dirname
const libraryRoot = path.resolve(projectRoot, '..')
const config = getDefaultConfig(projectRoot)

config.watchFolders = [libraryRoot]
config.resolver.nodeModulesPaths = [path.resolve(projectRoot, 'node_modules')]
config.resolver.extraNodeModules = { '@sarvika/drawingbook-react-native': path.join(libraryRoot, 'src') }
config.resolver.blockList = [new RegExp(`${libraryRoot.replace(/[/\\]/g, '[/\\\\]')}[/\\\\]node_modules[/\\\\].*`)]

module.exports = config
