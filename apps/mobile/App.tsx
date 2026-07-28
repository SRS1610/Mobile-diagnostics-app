// Thin re-export so Expo's default entry (node_modules/expo/AppEntry.js,
// which imports "../../App" relative to the project root) can find the app
// root, while the actual implementation lives under src/ with everything else.
export { default } from './src/App';
