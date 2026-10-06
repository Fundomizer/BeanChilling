import type { Farm } from "@/types/farms";
import type { ActivityLog, FailedLogins, InactiveAccounts, SuspendedAccounts } from "@/types/monitoring";
import type { APIStatus, LogLine, ServerErrors, SystemBackup, SystemHealth } from "@/types/system";
import type { User } from "@/types/user";
import type { Notification } from "@/types/notification";

export const sampleFarms: Farm[] = [
    {
        id: "farm_1",
        ownerId: "usr_1",
        ownerName: "Amara Okafor",
        treeCount: 12840,
        coords: [-1.6777, 29.2499],
        name: "Kivu Highlands",
        altitude: "1,650m",
        processes: "Washed",
        size: "18.4 ha",
    },
    {
        id: "farm_2",
        ownerId: "usr_3",
        ownerName: "Hannah Lee",
        treeCount: 18120,
        coords: [19.9071, 99.8305],
        name: "North Peak Estate",
        altitude: "1,420m",
        processes: "Natural",
        size: "24.1 ha",
    },
    {
        id: "farm_3",
        ownerId: "usr_2",
        ownerName: "Mateo Silva",
        treeCount: 9440,
        coords: [10.9639, -75.9336],
        name: "Finca La Esperanza",
        altitude: "1,780m",
        processes: "Honey",
        size: "12.8 ha",
    },
    {
        id: "farm_4",
        ownerId: "usr_4",
        ownerName: "David Kamau",
        treeCount: 25300,
        coords: [-0.4246, 36.9517],
        name: "Green Plot Co-op",
        altitude: "1,900m",
        processes: "Washed",
        size: "31.6 ha",
    },
];

export const sampleUsers: User[] = [
    {
        id: "usr_1",
        fname: "Amara",
        lname: "Okafor",
        role: "Farmer",
        status: "Active",
        lastActive: "2 min ago",
    },
    {
        id: "usr_2",
        fname: "Mateo",
        lname: "Silva",
        role: "Roaster",
        status: "Active",
        lastActive: "18 min ago",
    },
    {
        id: "usr_3",
        fname: "Hannah",
        lname: "Lee",
        role: "Farmer",
        status: "Active",
        lastActive: "1 hr ago",
    },
    {
        id: "usr_4",
        fname: "David",
        lname: "Kamau",
        role: "Farmer",
        status: "Suspended",
        lastActive: "12 days ago",
    },
    {
        id: "usr_5",
        fname: "Sofia",
        lname: "Reyes",
        role: "Roaster",
        status: "Inactive",
        lastActive: "34 days ago",
    },
];

export const sampleActivityLogs: ActivityLog[] = [
    {
        id: "1",
        action: "Updated boundary",
        username: "Amara Okafor",
        userRole: "Farmer",
        resource: "Kivu Highlands",
        timestamp: "2026-10-01T15:28:00Z",
    },
    {
        id: "2",
        action: "Added tree records",
        username: "Mateo Silva",
        userRole: "Roaster",
        resource: "Finca La Esperanza",
        timestamp: "2026-10-01T15:12:00Z",
    },
    {
        id: "3",
        action: "Exported report",
        username: "Hannah Lee",
        userRole: "Farmer",
        resource: "North Peak Estate",
        timestamp: "2026-10-01T14:30:00Z",
    },
    {
        id: "4",
        action: "Updated user role",
        username: "Maya Chen",
        userRole: "Admin",
        resource: "Mateo Silva",
        timestamp: "2026-10-01T13:30:00Z",
    },
    {
        id: '5',
        action: "Created farm profile",
        username: "Samuel Torres",
        userRole: "Farmer",
        resource: "Emerald Valley Farm",
        timestamp: "2026-10-01T12:45:00Z",
    },
    {
        id: '6',
        action: "Approved certification",
        username: "Olivia Wright",
        userRole: "Admin",
        resource: "Rainforest Alliance Certificate",
        timestamp: "2026-10-01T11:20:00Z",
    },
    {
        id: '7',
        action: "Uploaded harvest report",
        username: "Carlos Mendoza",
        userRole: "Farmer",
        resource: "September Harvest Report",
        timestamp: "2026-10-01T10:55:00Z",
    },
    {
        id: '8',
        action: "Added quality assessment",
        username: "Keiko Tanaka",
        userRole: "Roaster",
        resource: "Lot #BC-2401",
        timestamp: "2026-10-01T09:40:00Z",
    },
    {
        id: '9',
        action: "Archived farm record",
        username: "Daniel Kim",
        userRole: "Admin",
        resource: "Sunrise Plantation",
        timestamp: "2026-10-01T08:15:00Z",
    },
    {
        id: '10',
        action: "Updated crop data",
        username: "Grace Njeri",
        userRole: "Farmer",
        resource: "Mountain View Estate",
        timestamp: "2026-10-01T07:50:00Z",
    },
];

export const sampleApiStatuses: APIStatus[] = [
    {
        id: 1,
        name: "Core API",
        status: "Operational",
        speed: "82ms",
    },
    {
        id: 2,
        name: "Authentication",
        status: "Operational",
        speed: "61ms",
    },
    {
        id: 3,
        name: "GIS & Mapping",
        status: "Offline",
        speed: "--",
    },
    {
        id: 4,
        name: "Notification Service",
        status: "Operational",
        speed: "94ms",
    },
];

export const sampleServerHealth: SystemHealth = {
    cpuLoad: 34,
    memoryUsage: 5.1,
    maxMemory: 8,
    storageUsed: 148,
    maxStorage: 320,
    uptime: "42d 8h",
};

export const sampleLogs: LogLine[] = [
    {
        id: "log_1",
        time: "10:42:18",
        level: "INFO",
        message: "GET /api/farms",
        detail: "200  84ms",
    },
    {
        id: "log_2",
        time: "10:42:16",
        level: "INFO",
        message: "Background sync completed",
        detail: "1,248 records",
    },
    {
        id: "log_3",
        time: "10:41:52",
        level: "WARN",
        message: "Request latency exceeded",
        detail: "/api/gis/tiles",
    },
    {
        id: "log_4",
        time: "10:41:31",
        level: "INFO",
        message: "User session refreshed",
        detail: "usr_8421",
    },
    {
        id: "log_5",
        time: "10:40:58",
        level: "INFO",
        message: "Database health check",
        detail: "healthy",
    },
    {
        id: "log_6",
        time: "10:40:22",
        level: "ERROR",
        message: "Failed to connect to cache layer",
        detail: "timeout after 3000ms",
    },
    {
        id: "log_7",
        time: "10:39:47",
        level: "INFO",
        message: "POST /api/users/login",
        detail: "200  112ms",
    },
];

export const sampleBackups: SystemBackup[] = [
    {
        id: 1048,
        name: "Full System Backup #1048",
        type: "Automatic",
        contents: ["Database", "Configurations", "Settings"],
        date: "2025-02-17",
        time: "08:42 UTC",
        size: 2.4,
        status: "Complete",
    },
    {
        id: 1047,
        name: "Full System Backup #1047",
        type: "Automatic",
        contents: ["Database", "Configurations", "Settings"],
        date: "2025-02-16",
        time: "08:01 UTC",
        size: 2.3,
        status: "Complete",
    },
    {
        id: 1046,
        name: "Database & Settings Backup #1046",
        type: "Automatic",
        contents: ["Database", "Settings"],
        date: "2025-02-15",
        time: "08:03 UTC",
        size: 1.8,
        status: "Complete",
    },
];

export const sampleFailedLogins: FailedLogins[] = [
    {
        id: "fl_1",
        ip: "41.90.12.6",
        location: "Kigali, Rwanda",
        user: { id: "usr_1", fname: "Amara", lname: "Okafor", role: "Farmer", status: "Active", lastActive: "2 min ago" },
        attempts: 3,
        date: "2025-02-17",
        time: "09:12 UTC",
    },
    {
        id: "fl_2",
        ip: "203.0.113.42",
        location: "Bogotá, Colombia",
        user: { id: "usr_2", fname: "Mateo", lname: "Silva", role: "Roaster", status: "Active", lastActive: "18 min ago" },
        attempts: 5,
        date: "2025-02-17",
        time: "07:48 UTC",
    },
    {
        id: "fl_3",
        ip: "198.51.100.23",
        location: "Chiang Rai, Thailand",
        user: { id: "usr_3", fname: "Hannah", lname: "Lee", role: "Farmer", status: "Active", lastActive: "1 hr ago" },
        attempts: 2,
        date: "2025-02-16",
        time: "22:05 UTC",
    },
    {
        id: "fl_4",
        ip: "192.0.2.77",
        location: "Nairobi, Kenya",
        user: { id: "usr_4", fname: "David", lname: "Kamau", role: "Farmer", status: "Suspended", lastActive: "12 days ago" },
        attempts: 7,
        date: "2025-02-15",
        time: "14:30 UTC",
    },
];

export const sampleInactiveAccounts: InactiveAccounts[] = [
    {
        id: "ia_1",
        user: { id: "usr_6", fname: "Noah", lname: "Williams", role: "Farmer", status: "Inactive", lastActive: "45 days ago" },
        timeInactive: "45 days",
    },
    {
        id: "ia_2",
        user: { id: "usr_7", fname: "Elena", lname: "Torres", role: "Roaster", status: "Inactive", lastActive: "60 days ago" },
        timeInactive: "60 days",
    },
    {
        id: "ia_3",
        user: { id: "usr_8", fname: "Kwame", lname: "Boateng", role: "Farmer", status: "Inactive", lastActive: "90 days ago" },
        timeInactive: "90 days",
    },
];

// services/sampleData.ts (add alongside your existing samples)
export const sampleServerErrors: ServerErrors[] = [
    {
        id: "err_1",
        error: "Database connection timeout",
        severity: "Critical",
        service: "farm-api",
        occurences: 18,
        date: "2025-02-17",
        time: "10:41 UTC",
    },
    {
        id: "err_2",
        error: "Queue processing delayed",
        severity: "Warning",
        service: "worker-02",
        occurences: 7,
        date: "2025-02-17",
        time: "10:23 UTC",
    },
    {
        id: "err_3",
        error: "Storage threshold exceeded",
        severity: "Warning",
        service: "media-store",
        occurences: 3,
        date: "2025-02-17",
        time: "09:45 UTC",
    },
];

// services/sampleData.ts
export const sampleSuspendedAccounts: SuspendedAccounts[] = [
    {
        id: "sa_1",
        user: { id: "usr_4", fname: "David", lname: "Kamau", role: "Farmer", status: "Suspended", lastActive: "12 days ago" },
        reason: "Repeated failed logins",
        dateSuspended: "2025-02-12",
        timeSuspended: "14:30 UTC",
    },
    {
        id: "sa_2",
        user: { id: "usr_7", fname: "Noah", lname: "Williams", role: "Roaster", status: "Suspended", lastActive: "20 days ago" },
        reason: "Policy violation",
        dateSuspended: "2025-02-04",
        timeSuspended: "09:15 UTC",
    },
    {
        id: "sa_3",
        user: { id: "usr_9", fname: "Priya", lname: "Nair", role: "Farmer", status: "Suspended", lastActive: "25 days ago" },
        reason: "Owner request",
        dateSuspended: "2025-01-28",
        timeSuspended: "17:05 UTC",
    },
];

export const sampleNotifications: Notification[] = [
    {
        id: "notif_1",
        title: "Suspicious login blocked",
        description: "12 repeated login attempts from a new location were blocked.",
        notificationType: "Security",
        date: "2025-02-17",
        time: "10:36 UTC",
    },
    {
        id: "notif_2",
        title: "3 accounts require review",
        description: "Inactive users have passed your 30-day threshold.",
        notificationType: "User management",
        date: "2025-02-17",
        time: "09:42 UTC",
    },
    {
        id: "notif_3",
        title: "Farm boundary updated",
        description: "Amara Okafor updated the Kivu Highlands north plot.",
        notificationType: "Farm activity",
        date: "2025-02-17",
        time: "08:30 UTC",
    },
    {
        id: "notif_4",
        title: "Automatic backup completed",
        description: "Database and configurations were backed up successfully.",
        notificationType: "System",
        date: "2025-02-17",
        time: "08:42 UTC",
    },
    {
        id: "notif_5",
        title: "New roaster account created",
        description: "Sofia Reyes registered a new account pending approval.",
        notificationType: "User management",
        date: "2025-02-16",
        time: "16:05 UTC",
    },
    {
        id: "notif_6",
        title: "Failed login threshold exceeded",
        description: "David Kamau's account was automatically suspended.",
        notificationType: "Security",
        date: "2025-02-16",
        time: "14:30 UTC",
    },
];