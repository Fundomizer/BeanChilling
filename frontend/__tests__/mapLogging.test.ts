import { routeMapLog } from '../src/services/gis/mapLogging';

const log = (message: string, level = 'warning') => ({ message, level, tag: 'Mbgl' });

test('drops the style features this MapLibre build skips', () => {
    expect(routeMapLog(log("{com.frontend}[ParseStyle]: layer doesn't support this property"))).toBe('drop');
    expect(routeMapLog(log('{com.frontend}[ParseStyle]: source must have tiles'))).toBe('drop');
});

test('quiets failed or cancelled map downloads instead of raising a red error', () => {
    // The two seen on a Vivo, 2026-09-25
    expect(routeMapLog(log('{com.frontend}[Style]: Failed to load sprite: Error processing the request', 'error'))).toBe('quiet');
    expect(routeMapLog(log('Request failed due to a permanent error: stream was reset: CANCEL'))).toBe('quiet');
    expect(routeMapLog(log('{com.frontend}[Style]: Failed to load tile 14/13590/7478: timeout', 'error'))).toBe('quiet');
});

test('leaves anything else to MapLibre, so real problems still show', () => {
    expect(routeMapLog(log('{com.frontend}[Style]: Failed to parse style: invalid JSON', 'error'))).toBe('default');
    expect(routeMapLog(log('{com.frontend}[ParseStyle]: expected an object', 'error'))).toBe('default');
    expect(routeMapLog(log('OpenGL context lost', 'error'))).toBe('default');
});

test('a tile source timing out or an unreachable host is quiet, not a red banner', () => {
    expect(routeMapLog({ level: 'error', message: '{com.frontend}[Style]: Failed to load source maptiler_planet_v4: timeout' })).toBe('quiet');
    expect(routeMapLog({ level: 'error', message: 'Unable to resolve host "api.maptiler.com": No address associated with hostname' })).toBe('quiet');
    expect(routeMapLog({ level: 'error', message: 'glClientWaitSync failed.' })).toBe('quiet');
});
