/**
 * After signing in or signing up, the owner's Home replaces everything under
 * it: Coffee farms and the sign-in form stay out of the back stack, so the
 * phone's back key on Home closes the app instead of showing the sign-in
 * screens to someone who is signed in (QA 2026-11-09, B1).
 */
export function openOwnerHome(fallback?: { navigate: (name: 'Home') => void }) {
    // Loaded here, not at the top: screens are often tested with the navigation library mocked
    const { navigationRef } = require('./navigationRef') as typeof import('./navigationRef')
    if (navigationRef.isReady()) {
        navigationRef.reset({ index: 0, routes: [{ name: 'Home' }] })
        return
    }
    fallback?.navigate('Home')
}
