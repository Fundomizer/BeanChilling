import { SidebarNavigationSectionsSubheadings } from "./untitled-ui/application/app-navigation/base-components/sidebar-section-divider";
import type { NavItemType } from "./untitled-ui/application/app-navigation/config";
import "@/styles/sidebar.css"
import logo from "@/assets/logo.svg"
import { useLocation } from "react-router-dom";

// TODO there's probably a better way to import all these lmao...
import dashboardIcon from "@/assets/sidebar-icons/dashboard.svg?react"
import notificationsIcon from "@/assets/sidebar-icons/notifications.svg?react"
import userActivityIcon from "@/assets/sidebar-icons/user-activity.svg?react"
import failedLoginIcon from "@/assets/sidebar-icons/failed-login.svg?react"
import inactiveAccountsIcon from "@/assets/sidebar-icons/inactive-accounts.svg?react"
import serverErrorsIcon from "@/assets/sidebar-icons/server-errors.svg?react"
import suspendedAccountsIcon from "@/assets/sidebar-icons/suspended-accounts.svg?react"
import manageUsersIcon from "@/assets/sidebar-icons/manage-users.svg?react"
import farmsIcon from "@/assets/sidebar-icons/farms.svg?react"
import serverIcon from "@/assets/sidebar-icons/server.svg?react"
import settingsIcon from "@/assets/sidebar-icons/settings.svg?react"
import backupRestorationIcon from "@/assets/sidebar-icons/backup-restoration.svg?react"
import { ArrowLeft, ArrowRight } from "@untitledui/icons";
import { Button } from "react-aria-components";
import { useState } from "react";

const sideNavItems: Array<{ label: string; items: NavItemType[] }> = [
    {
        label: "Overview",
        items: [
            { label: "Dashboard", href: "/", icon: dashboardIcon },
            { label: "Notifications", href: "/notifications", icon: notificationsIcon },
        ],
    },
    {
        label: "Monitoring",
        items: [
            { label: "User Activity Logs", href: "/user-activity-logs", icon: userActivityIcon },
            { label: "Failed Login Attempts", href: "/failed-login-attempts", icon: failedLoginIcon },
            { label: "Inactive Accounts", href: "/inactive-accounts", icon: inactiveAccountsIcon },
            { label: "Server Errors", href: "/server-errors", icon: serverErrorsIcon },
            { label: "Suspended Accounts", href: "/suspended-accounts", icon: suspendedAccountsIcon },
        ]
    },
    {
        label: "Management",
        items: [
            { label: "Manage Users", href: "/farms", icon: farmsIcon },
            { label: "Farms", href: "/manage-users", icon: manageUsersIcon },
        ]
    },
    {
        label: "System",
        items: [
            { label: "Server", href: "/server", icon: serverIcon },
            { label: "Settings", href: "/settings", icon: settingsIcon },
            { label: "Backup & Restoration", href: "/backup-and-restoration", icon: backupRestorationIcon },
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