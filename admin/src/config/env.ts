export const env = {
    apiBaseUrl: (import.meta.env.VITE_API_BASE_URL ?? "").replace(/\/+$/, ""),
    tunnelDiscoveryUrl: import.meta.env.VITE_TUNNEL_DISCOVERY_URL ?? "",
} as const;