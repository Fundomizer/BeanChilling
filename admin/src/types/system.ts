export interface apiStatus {
    id: string | number,
    name: string,
    status: "Operational" | "Offline" | "Pending",
    speed: string // TODO confirm what this is. This is either respond time or speed in ms
}

export interface systemHealth {
    cpuLoad: number,
    memoryUsage: number,
    maxMemory: number,
    storageUsed: number,
    maxStorage: number,
    uptime: string | number | Date,
}

export interface logLine {
    id: string;
    time: string;
    level: "INFO" | "WARN" | "ERROR";
    message: string;
    detail?: string;
}