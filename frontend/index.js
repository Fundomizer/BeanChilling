/**
 * @format
 */

import { AppRegistry, LogBox } from 'react-native';

// The tab called Home sits inside the stack route called Home on purpose
// (section 20); React Navigation warns about the nesting in development only.
LogBox.ignoreLogs(['Found screens with the same name nested inside one another']);
import App from './App';
import { name as appName } from './app.json';

AppRegistry.registerComponent(appName, () => App);
