import DeviceInfo from 'react-native-device-info';

/**
 * The version of the app that is actually installed, as the phone reports it.
 *
 * It is read from the installed package rather than copied into the code, so
 * android/app/build.gradle (versionName, versionCode) stays the one place a
 * release bumps, and this can never disagree with what was built. Shown in
 * Settings and on the sign-in screen so a tester can say which build they
 * have when something goes wrong.
 */
export function getAppVersion(): { version: string; build: string } {
    return { version: DeviceInfo.getVersion(), build: DeviceInfo.getBuildNumber() }
}

/** "Version 0.2.2-alpha (build 6)" */
export function getAppVersionLabel(): string {
    const { version, build } = getAppVersion()
    return `Version ${version} (build ${build})`
}
