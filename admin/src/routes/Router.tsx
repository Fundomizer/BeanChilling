import AppLayout from "@/layouts/AppLayout";
import FarmsPage from "@/pages/management/FarmsPage";
import ManageUsersPage from "@/pages/management/ManageUsers";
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
import { createBrowserRouter } from "react-router-dom";

export const router = createBrowserRouter([
    {
        Component: AppLayout,
        path: '/',
        children: [
            // Overview
            { index: true, Component: DashboardPage },
            { path: 'notifications', Component: NotificationsPage },

            // Monitoring
            { path: 'user-activity-logs', Component: UserActivityLogsPage },
            { path: 'failed-login-attempts', Component: FailedLoginAttemptsPage },
            { path: 'inactive-accounts', Component: InActiveAccountsPage },
            { path: 'server-errors', Component: ServerErrosPage },
            { path: 'suspended-accounts', Component: SuspendedUsersPage },

            // Management
            { path: 'farms', Component: FarmsPage },
            { path: 'manage-users', Component: ManageUsersPage },

            // System
            { path: 'backup-and-restoration', Component: BackupAndResotrationPage },
            { path: 'server', Component: ServerPage },
            { path: 'settings', Component: SettingsPage }
        ]
    },
])