import { SidebarNavigationSectionsSubheadings } from "./untitled-ui/application/app-navigation/base-components/sidebar-section-divider";
import type { NavItemType } from "./untitled-ui/application/app-navigation/config";
import "@/styles/sidebar.css"

const sideNavItems: Array<{ label: string; items: NavItemType[] }> = [
    {
        label: "Overview",
        items: [
            { label: "Dashboard", href: "/" },
            { label: "Notifications", href: "/notifications" },
        ],
    },
    {
        label: "Monitoring",
        items: [
            { label: "User Activity Logs", href: "/user-activity-logs" },
            { label: "Failed Login Attempts", href: "/failed-login-attempts" },
            { label: "Inactive Accounts", href: "/inactive-accounts" },
            { label: "Server Errors", href: "/server-errors" },
            { label: "Suspended Accounts", href: "/suspended-accounts" },
        ]
    },
    {
        label: "Management",
        items: [
            { label: "Manage Users", href: "/farms" },
            { label: "Farms", href: "/manage-users" },
        ]
    },
    {
        label: "System",
        items: [
            { label: "Server", href: "/server" },
            { label: "Settings", href: "/settings" },
            { label: "Backup & Restoration", href: "/backup-and-restoration" },
        ]
    },
]



export default function AppSidebar() {
    return (
        <SidebarNavigationSectionsSubheadings items={sideNavItems} accountCard={true}></SidebarNavigationSectionsSubheadings>
    )
}