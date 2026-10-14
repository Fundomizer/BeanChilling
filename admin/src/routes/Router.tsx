import AppLayout from "@/layouts/AppLayout";
import AuthLayout from "@/layouts/AuthLayout";
import LoginPage from "@/pages/auth/LoginPage";
import FarmsPage from "@/pages/management/FarmsPage";
import ManageUsersPage from "@/pages/management/ManageUsersPage";
import FailedLoginAttemptsPage from "@/pages/monitoring/FailedLoginAttemptsPage";
import InactiveAccountsPage from "@/pages/monitoring/InactiveAccountsPage";
import ServerErrosPage from "@/pages/monitoring/ServerErrorsPage";
import SuspendedUsersPage from "@/pages/monitoring/SuspendedAccountsPage";
import UserActivityLogsPage from "@/pages/monitoring/UserActivityLogsPage";
import DashboardPage from "@/pages/overview/DashboardPage";
import NotificationsPage from "@/pages/overview/NotificationsPage";
import BackupAndResotrationPage from "@/pages/system/BackupAndRestorationPage";
import ServerPage from "@/pages/system/ServerPage";
import SettingsPage from "@/pages/system/SettingsPage";
import { loadSession } from "@/services/session";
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
            { path: 'failed-login-attempts', Component: FailedLoginAttemptsPage, handle: { crumb: "Failed Login Attempts" } },
            { path: 'inactive-accounts', Component: InactiveAccountsPage, handle: { crumb: "Inactive Accounts" } },
            { path: 'server-errors', Component: ServerErrosPage, handle: { crumb: "Server Errors" } },
            { path: 'suspended-accounts', Component: SuspendedUsersPage, handle: { crumb: "Suspended Accounts" } },

            // Management
            { path: 'farms', Component: FarmsPage, handle: { crumb: "Farms" } },
            { path: 'manage-users', Component: ManageUsersPage, handle: { crumb: "Manage Users" } },

            // System
            { path: 'backup-and-restoration', Component: BackupAndResotrationPage, handle: { crumb: "Backup & Restoration" } },
            { path: 'server', Component: ServerPage, handle: { crumb: "Server" } },
            { path: 'settings', Component: SettingsPage, handle: { crumb: "Settings" } }
        ]
    },
])