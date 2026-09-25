// NOTE: Make sure to add a declare statement for each environment variable
declare module '@env' {
    export const MAPTILER_KEY: string;
    export const API_BASE_URL: string;
    export const API_BASE_URL_LOCAL: string;
    export const TUNNEL_DISCOVERY_URL: string;
    export const USE_MOCK_API: string;
}

// Hermes provides atob; the React Native typings just do not declare it
declare function atob(data: string): string;
