/**
 * Stand-ins for the native modules a rendered screen reaches for.
 *
 * These make a tree mount under jest; they do not make it behave. A test that
 * passes against these has shown the components wire together, not that the
 * map draws or the camera opens. Those need the app on a device.
 */
jest.mock('@maplibre/maplibre-react-native', () => ({
    MapView: 'MapView',
    Camera: 'Camera',
    MarkerView: 'MarkerView',
    PointAnnotation: 'PointAnnotation',
    ShapeSource: 'ShapeSource',
    FillLayer: 'FillLayer',
    LineLayer: 'LineLayer',
    Logger: { setLogCallback: jest.fn() },
}));

jest.mock('react-native-image-picker', () => ({
    launchCamera: jest.fn(async () => ({ assets: [] })),
    launchImageLibrary: jest.fn(async () => ({ assets: [] })),
}));

jest.mock('react-native-qrcode-svg', () => 'QRCode');

jest.mock('@react-native-vector-icons/material-design-icons', () => 'MaterialDesignIcons');

jest.mock('react-native-get-location', () => ({
    __esModule: true,
    default: { getCurrentPosition: jest.fn(async () => ({ latitude: 0, longitude: 0 })) },
    isLocationError: () => false,
}));

// Hands the photo back unchanged, so tests see the camera's own uri
jest.mock('@bam.tech/react-native-image-resizer', () => ({
    __esModule: true,
    default: { createResizedImage: jest.fn(async (uri) => ({ uri })) },
}));

jest.mock('react-native-camera-kit', () => ({
    Camera: 'Camera',
}));

jest.mock('@react-native-camera-roll/camera-roll', () => ({
    CameraRoll: { saveAsset: jest.fn(async () => ({})) },
}));

jest.mock('@dr.pogodin/react-native-fs', () => ({
    CachesDirectoryPath: '/cache',
    DocumentDirectoryPath: '/documents',
    writeFile: jest.fn(async () => undefined),
    copyFile: jest.fn(async () => undefined),
    exists: jest.fn(async () => true),
    mkdir: jest.fn(async () => undefined),
    unlink: jest.fn(async () => undefined),
    // Not a JPEG, so the on-phone foliage check reports "no answer" by default
    readFile: jest.fn(async () => ''),
}));

// Importing the real package needs its native module, which jest doesn't have.
// Tests that care about the exact version mock it themselves.
jest.mock('react-native-device-info', () => ({
    __esModule: true,
    default: { getVersion: () => '0.0.0-test', getBuildNumber: () => '0' },
}));
