import AppMetricsCard from "@/components/AppMetricsCard";
import "@/styles/pages/dashboard.css"
import userIcon from "@/assets/icons/users-icon.svg?react"
import activityIcon from "@/assets/icons/activity-icon.svg?react"
import farmsIcon from "@/assets/icons/farms-icon.svg?react"
import suspendedIcon from "@/assets/icons/suspend-icon.svg?react"
import { createElement } from "react";

export default function DashboardPage() {

    return (
        <div>
            <header>
                <h1>Greetings!</h1>
                <p>Here’s what’s happening across your network today.</p>
            </header>
            <div className="summary-cards-wrapper">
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
            <div id="system-activities-card">

            </div>
            <div id="quick-monitoring-card">

            </div>
            <p> Welcome to the dashboard page</p>
        </div >
    )
}