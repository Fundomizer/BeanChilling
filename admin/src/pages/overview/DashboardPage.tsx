import activityIcon from "@/assets/icons/activity-icon.svg?react";
import farmsIcon from "@/assets/icons/farms-icon.svg?react";
import suspendedIcon from "@/assets/icons/suspend-icon.svg?react";
import userIcon from "@/assets/icons/users-icon.svg?react";
import { AppList, AppListItem } from "@/components/AppListItems";
import AppMetricsCard from "@/components/AppMetricsCard";
import DefaultUserIcon from "@/components/DefaultUserIcon";
import PageHeader from "@/components/PageHeader";
import { ProgressBar } from "@/components/untitled-ui/base/progress-indicators/progress-indicators";
import AppCardWrapper from "@/components/wrappers/AppCardWrapper";
import { sampleActivityLogs } from "@/services/sampleData";
import "@/styles/pages/dashboard.css";
import type { ActivityLog } from "@/types/monitoring";
import { createElement, useState } from "react";

export default function DashboardPage() {


    const [recentActivities, setRecentActivities] = useState<ActivityLog[]>(sampleActivityLogs);

    return (
        <>
            <PageHeader header="Greetings!" description="Here’s what’s happening across your network today."></PageHeader>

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