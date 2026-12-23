// app.json holds the app's settings. This adds one at build time: EXPO_BASE_URL, the path the web build is served
// under (such as /drawingbook-react-native on GitHub Pages). Unset, as in local development, the site is served at /.
module.exports = ({ config }) => {
  const baseUrl = process.env.EXPO_BASE_URL?.replace(/\/+$/, '')
  return baseUrl ? { ...config, experiments: { ...config.experiments, baseUrl } } : config
}
