export interface APIStatus {
    id: string | number,
    name: string,
    status: "Operational" | "Offline" | "Pending",
    speed: string // TODO confirm what this is. This is either respond time or speed in ms
}

export interface SystemHealth {
    cpuLoad: number,
    memoryUsage: number,
    maxMemory: number,
    storageUsed: number,
    maxStorage: number,
    uptime: string | number | Date,
}

export interface LogLine {
    id: string;
    time: string;
    level: "INFO" | "WARN" | "ERROR";
    message: string;
    detail?: string;
}

export interface SystemBackup {
    id: string | number,
    name: string,
    type: "Manual" | "Automatic",
    contents: ("Database" | "Configurations" | "Settings")[],
    date: string,
    time: string,
    size: number,
    status: "Complete" | "In Progress" | "Failed"
}

export interface ServerErrors {
    id: string,
    error: string,
    severity: "Critical" | "Warning"
    service: string, // TODO change this to a the set of services later on
    occurences: number,
    date: string,
    time: string,
}