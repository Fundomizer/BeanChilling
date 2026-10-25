/// <reference types="vite-plugin-svgr/client" />
/// <reference types="vite/client" />

interface ImportMetaEnv {
    readonly VITE_API_BASE_URL?: string;
    readonly VITE_TUNNEL_DISCOVERY_URL?: string;
}

interface ImportMeta {
    readonly env: ImportMetaEnv;
}