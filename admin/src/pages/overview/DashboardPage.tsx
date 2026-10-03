import AppMetricsCard from "@/components/AppMetricsCard";
import "@/styles/pages/dashboard.css"
import userIcon from "@/assets/icons/users-icon.svg?react"
import activityIcon from "@/assets/icons/activity-icon.svg?react"
import farmsIcon from "@/assets/icons/farms-icon.svg?react"
import suspendedIcon from "@/assets/icons/suspend-icon.svg?react"
import { createElement, useState } from "react";
import AppCardWrapper from "@/components/wrappers/AppCardWrapper";
import { AppList, AppListItem } from "@/components/AppListItems";
import type { activityLogs } from "@/types/logs";
import DefaultUserIcon from "@/components/DefaultUserIcon";
import { ProgressBar } from "@/components/untitled-ui/base/progress-indicators/progress-indicators";

export default function DashboardPage() {

    // Activity logs
    const activityLogs: activityLogs[] = [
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
    ]; // TODO this is a sample data as of the moment

    const [recentActivities, setRecentActivities] = useState<activityLogs[]>(activityLogs);

    return (
        <>
            <header>
                <h1>Greetings!</h1>
                <p>Here’s what’s happening across your network today.</p>
            </header>
            <div id="summary-cards-wrapper" className="card-container">
                <AppMetricsCard
                    label="total farmers"
                    data={1248}
                    subtitle="vs last month"
                    icon={createElement(userIcon)}
                    color="amber"
                />
                <AppMetricsCard
                    label="total roasters"
                    data={186}
                    subtitle="vs last month"
                    icon={createElement(activityIcon)}
                    color="blue"
                />
                <AppMetricsCard
                    label="Active farms"
                    data={942}
                    subtitle="vs last month"
                    icon={createElement(farmsIcon)}
                    color="green"
                />
                <AppMetricsCard
                    label="Suspended accounts"
                    data={18}
                    subtitle="vs last month"
                    icon={createElement(suspendedIcon)}
                    color="red"
                />
            </div>

            <div id="system-activities-card" className="card-container">
                <AppCardWrapper
                    className="activity-card"
                    header={{
                        title: "Recent activity",
                        description: "Latest activity accorss all users"
                    }}>
                    <AppList>
                        {
                            recentActivities && recentActivities
                                .slice(0, 3) // Limit to only 3
                                .map((activity) => {
                                    return <AppListItem
                                        label={activity.username}
                                        icon={DefaultUserIcon({ name: activity.username })}
                                        description={activity.action}
                                        right={activity.timestamp} />
                                })
                        }
                    </AppList>
                </AppCardWrapper>
                <AppCardWrapper
                    className="overview-card"
                    header={{
                        title: "System overview",
                        description: "Live infrastructure status"
                    }}
                >
                    <div className="progress-stack">
                        <ProgressBar min={0} max={100} value={67} labelPosition="top-right" topLeftLabel="CPU usage"></ProgressBar>
                        <ProgressBar min={0} max={100} value={69} labelPosition="top-right" topLeftLabel="Memory"></ProgressBar>
                        <ProgressBar min={0} max={100} value={67} labelPosition="top-right" topLeftLabel="Storage"></ProgressBar>
                    </div>
                </AppCardWrapper>
            </div>
            <div id="quick-monitoring-card" className="card-container">
            </div>
        </>
    )
}