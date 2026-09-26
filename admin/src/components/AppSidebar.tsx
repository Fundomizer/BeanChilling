import { SidebarNavigationSectionsSubheadings } from "./untitled-ui/application/app-navigation/base-components/sidebar-section-divider";
import type { NavItemType } from "./untitled-ui/application/app-navigation/config";


const sideNavItems: Array<{ label: string; items: NavItemType[] }> = [
    {
        label: "Overview",
        items: [
            { label: "Dashboard" },
            { label: "Notifications" },
        ],
    },
    {
        label: "Monitoring",
        items: [
            { label: "User Activity Logs" },
            { label: "Failed Login Attempts" },
            { label: "Inactive Accounts" },
            { label: "Server Errors" },
            { label: "Suspended Accounts" },
        ]
    },
    {
        label: "Management",
        items: [
            { label: "Manage Users" },
            { label: "Farms" },
        ]
    },
    {
        label: "System",
        items: [
            { label: "Server" },
            { label: "Settings" },
            { label: "Backup & Restoration" },
        ]
    },
]



export default function AppSidebar() {
    return (
        <SidebarNavigationSectionsSubheadings items={sideNavItems} accountCard={true}></SidebarNavigationSectionsSubheadings>
    )
}