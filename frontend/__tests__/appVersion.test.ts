import { getAppVersion, getAppVersionLabel } from '../src/services/appVersion';

// The real values come from the installed package, which the phone reports
jest.mock('react-native-device-info', () => ({
    __esModule: true,
    default: { getVersion: () => '0.2.2-alpha', getBuildNumber: () => '6' },
}));

test('reads the installed version and build number', () => {
    expect(getAppVersion()).toEqual({ version: '0.2.2-alpha', build: '6' });
});

test('the label a tester can quote reads "Version <name> (build <number>)"', () => {
    expect(getAppVersionLabel()).toBe('Version 0.2.2-alpha (build 6)');
});
