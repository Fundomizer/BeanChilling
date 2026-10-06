import { SidebarNavigationSectionsSubheadings } from "./untitled-ui/application/app-navigation/base-components/sidebar-section-divider";
import type { NavItemType } from "./untitled-ui/application/app-navigation/config";
import "@/styles/sidebar.css"
import logo from "@/assets/logo.svg"
import { useLocation } from "react-router-dom";

// TODO there's probably a better way to import all these lmao...
import dashboardIcon from "@/assets/icons/dashboard-icon.svg?react"
import notificationsIcon from "@/assets/icons/bell-icon.svg?react"
import userActivityIcon from "@/assets/icons/activity-icon.svg?react"
import failedLoginIcon from "@/assets/icons/lock-icon.svg?react"
import inactiveAccountsIcon from "@/assets/icons/clock-icon.svg?react"
import serverErrorsIcon from "@/assets/icons/errors-icon.svg?react"
import suspendedAccountsIcon from "@/assets/icons/suspend-icon.svg?react"
import manageUsersIcon from "@/assets/icons/users-icon.svg?react"
import farmsIcon from "@/assets/icons/farms-icon.svg?react"
import serverIcon from "@/assets/icons/server-icon.svg?react"
import settingsIcon from "@/assets/icons/gear-icon.svg?react"
import backupRestorationIcon from "@/assets/icons/backup-restoration-icon.svg?react"
import { ArrowLeft, ArrowRight } from "@untitledui/icons";
import { Button } from "react-aria-components";
import { useState } from "react";

const sideNavItems: Array<{ label: string; items: NavItemType[] }> = [
    {
        label: "Overview",
        items: [
            { label: "Dashboard", href: "/admin-panel", icon: dashboardIcon },
            { label: "Notifications", href: "/admin-panel/notifications", icon: notificationsIcon },
        ],
    },
    {
        label: "Monitoring",
        items: [
            { label: "User Activity Logs", href: "/admin-panel/user-activity-logs", icon: userActivityIcon },
            { label: "Failed Login Attempts", href: "/admin-panel/failed-login-attempts", icon: failedLoginIcon },
            { label: "Inactive Accounts", href: "/admin-panel/inactive-accounts", icon: inactiveAccountsIcon },
            { label: "Server Errors", href: "/admin-panel/server-errors", icon: serverErrorsIcon },
            { label: "Suspended Accounts", href: "/admin-panel/suspended-accounts", icon: suspendedAccountsIcon },
        ]
    },
    {
        label: "Management",
        items: [
            { label: "Farms", href: "/admin-panel/farms", icon: farmsIcon },
            { label: "Manage Users", href: "/admin-panel/manage-users", icon: manageUsersIcon },
        ]
    },
    {
        label: "System",
        items: [
            { label: "Server", href: "/admin-panel/server", icon: serverIcon },
            { label: "Settings", href: "/admin-panel/settings", icon: settingsIcon },
            { label: "Backup & Restoration", href: "/admin-panel/backup-and-restoration", icon: backupRestorationIcon },
        ]
    },
]


export default function AppSidebar() {
    const { pathname } = useLocation()
    const [isCollapsed, setIsCollapsed] = useState(false)

    const imageLogo = <div className="image-logo-container">
        <img src={logo} alt="BeanChilling logo" className="image-logo"></img>
        <p>Bean<span>Chilling</span></p>
    </div>
    const sidebarFooter = <div className="side-bar-footer-container">
        <Button onPress={() => {
            setIsCollapsed(!isCollapsed)
        }}>
            {isCollapsed ? <ArrowRight /> : <ArrowLeft />}
            <span>Collapse sidebar</span>
        </Button>
    </div>

    return (
        <SidebarNavigationSectionsSubheadings
            items={sideNavItems}
            footer={sidebarFooter}
            logo={imageLogo}
            activeUrl={pathname}
            collapsed={isCollapsed}
        />
    )
}