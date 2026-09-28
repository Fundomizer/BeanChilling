import { SidebarNavigationSectionsSubheadings } from "./untitled-ui/application/app-navigation/base-components/sidebar-section-divider";
import type { NavItemType } from "./untitled-ui/application/app-navigation/config";
import "@/styles/sidebar.css"
import logo from "@/assets/logo.svg"
import { useLocation } from "react-router-dom";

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
    const { pathname } = useLocation()
    const imageLogo = <div className="image-logo-container">
        <img src={logo} alt="BeanChilling logo" className="image-logo"></img>
        <p>Bean<span>Chilling</span></p>
    </div>
    return (
        <SidebarNavigationSectionsSubheadings items={sideNavItems} accountCard={true} logo={imageLogo} activeUrl={pathname}></SidebarNavigationSectionsSubheadings>
    )
}