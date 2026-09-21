import { createNavigationContainerRef } from '@react-navigation/native';
import { RootStackParams } from '../types/navigationTypes';

/**
 * Lets code that lives outside any screen (e.g. the session-expiry handler)
 * navigate. Attached to the NavigationContainer in App.tsx.
 */
export const navigationRef = createNavigationContainerRef<RootStackParams>()
