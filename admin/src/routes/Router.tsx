import AppLayout from "@/layouts/AppLayout";
import AuthLayout from "@/layouts/AuthLayout";
import LoginPage from "@/pages/auth/LoginPage";
import { FarmMapPage } from "@/pages/management/FarmMapPage";
import { FarmRecordsPage } from "@/pages/management/FarmRecordsPage";
import FarmsPage from "@/pages/management/FarmsPage";
import ManageUsersPage from "@/pages/management/ManageUsersPage";
import UserActivityLogsPage from "@/pages/monitoring/ActivityLogsPage";
import ServerErrosPage from "@/pages/monitoring/ServerErrorsPage";
import DashboardPage from "@/pages/overview/DashboardPage";
import NotificationsPage from "@/pages/overview/NotificationsPage";
import BackupAndResotrationPage from "@/pages/system/BackupAndRestorationPage";
import ServerPage from "@/pages/system/ServerPage";
import SettingsPage from "@/pages/system/SettingsPage";
import { loadSession } from "@/services/session_services";
import { createBrowserRouter, redirect } from "react-router-dom";


// Functions for guarding routes
// Prevents unauthorized access via link manipulation
function requireSession() {
    if (!loadSession()) throw redirect("/");
    return null;
}

function redirectIfSignedIn() {
    if (loadSession()) throw redirect("/admin-panel");
    return null;
}

export const router = createBrowserRouter([
    {
        Component: AuthLayout,
        path: '/',
        loader: redirectIfSignedIn,
        children: [
            { index: true, Component: LoginPage }
        ]
    },
    {
        Component: AppLayout,
        path: '/admin-panel',
        loader: requireSession,
        children: [
            // Overview
            { index: true, Component: DashboardPage, handle: { crumb: "Dashboard" } },
            { path: 'notifications', Component: NotificationsPage, handle: { crumb: "Notifications" } },

            // Monitoring
            { path: 'user-activity-logs', Component: UserActivityLogsPage, handle: { crumb: "User Activity Logs" } },
            { path: 'server-errors', Component: ServerErrosPage, handle: { crumb: "Server Errors" } },

            // Management
            {
                path: 'farms', handle: { crumb: "Farms" },
                children: [
                    { index: true, Component: FarmsPage, },
                    { path: 'farm-map/:farmId', Component: FarmMapPage, handle: { crumb: "Map" } },
                    { path: 'farm-records/:farmId', Component: FarmRecordsPage, handle: { crumb: "Harvest records" } }
                ]
            },
            { path: 'manage-users', Component: ManageUsersPage, handle: { crumb: "Manage Users" } },

            // System
            { path: 'backup-and-restoration', Component: BackupAndResotrationPage, handle: { crumb: "Backup & Restoration" } },
            { path: 'server', Component: ServerPage, handle: { crumb: "Server" } },
            { path: 'settings', Component: SettingsPage, handle: { crumb: "Settings" } }
        ]
    },
])