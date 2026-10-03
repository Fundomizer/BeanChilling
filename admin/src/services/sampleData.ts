import type { farm } from "@/types/farms";
import type { activityLog } from "@/types/logs";
import type { user } from "@/types/user";

export const sampleFarms: farm[] = [
    {
        id: "farm_1",
        ownerId: "usr_1", // Amara Okafor
        coords: [-1.6778, 29.2638], // Rubavu, Rwanda
        name: "Kivu Highlands",
        altitude: "1,850m",
        processes: "Washed",
        size: "18.4 ha",
    },
    {
        id: "farm_2",
        ownerId: "usr_3", // Hannah Lee
        coords: [19.9105, 99.8406], // Chiang Rai, Thailand
        name: "North Peak Estate",
        altitude: "1,420m",
        processes: "Natural",
        size: "24.1 ha",
    },
    {
        id: "farm_3",
        ownerId: "usr_2", // Mateo Silva
        coords: [10.6025, -75.9890], // Huila, Colombia
        name: "Finca La Esperanza",
        altitude: "1,700m",
        processes: "Honey",
        size: "12.8 ha",
    },
    {
        id: "farm_4",
        ownerId: "usr_4", // David Kamau
        coords: [-0.4246, 36.9476], // Nyeri, Kenya
        name: "Green Plot Co-op",
        altitude: "1,950m",
        processes: "Washed",
        size: "31.6 ha",
    },
];

export const sampleUsers: user[] = [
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

export const activityLogs: activityLog[] = [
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
