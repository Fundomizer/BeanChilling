jest.mock('../src/navigation/navigationRef', () => ({ navigationRef: { isReady: () => false, navigate: jest.fn() } }));
jest.mock('../src/hooks/useOutbox', () => ({ needsUser: () => false, useOutbox: () => [] }));
jest.mock('../src/hooks/useConnectivity', () => ({ useConnectivity: () => 'online' }));
import { unreachableBannerText } from '../src/components/common/ConnectionBanner';

/** QA 2026-11-09 B12: with the phone online and the server down the banner said "Offline". */
test('says the server can\'t be reached, not that the phone is offline', () => {
    expect(unreachableBannerText(0)).toBe("Can't reach the server · showing data saved on this phone");
    expect(unreachableBannerText(1)).toBe("Can't reach the server · 1 change saved on this phone");
    expect(unreachableBannerText(3)).toContain('3 changes saved on this phone');
    expect(unreachableBannerText(0)).not.toMatch(/Offline/);
});
