import { TUNNEL_DISCOVERY } from '../utils/loadEnv'

/**
 * Learns the backend's current tunnel address without anyone pasting it into
 * Server Connection -- reads it from a small GitHub Gist the home server
 * updates on every start (backend/scripts/publish_tunnel_url.py). No token
 * needed to read: the Gist is secret (unlisted, not searchable) but its raw
 * content is fetchable by anyone who has this URL -- the same "obscure, not
 * secret" character the tunnel address itself already has.
 *
 * TUNNEL_DISCOVERY_URL blank (the default until publish_tunnel_url.py has
 * been run once) means this quietly finds nothing, same as if it were never
 * called -- Server Connection's manual paste still works as it always has.
 */
const DISCOVERY_TIMEOUT_MS = 6000

type DiscoveryPayload = {
    api_base?: string
}

/**
 * The address the Gist currently names, or null when there's nothing to
 * discover. A `?t=` cache-bust is included, though GitHub's raw-content CDN
 * may still lag an update by a few minutes -- fine: the difference is a few
 * minutes' wait, not "stuck until someone notices and pastes a new address."
 */
export async function discoverApiBase(): Promise<string | null> {
    if (!TUNNEL_DISCOVERY) return null

    const controller = new AbortController()
    const timeout = setTimeout(() => controller.abort(), DISCOVERY_TIMEOUT_MS)
    try {
        const response = await fetch(`${TUNNEL_DISCOVERY}?t=${Date.now()}`, { signal: controller.signal })
        if (!response.ok) return null
        const body = (await response.json()) as DiscoveryPayload
        return typeof body.api_base === 'string' && /^https:\/\//.test(body.api_base) ? body.api_base : null
    } catch {
        return null
    } finally {
        clearTimeout(timeout)
    }
}
