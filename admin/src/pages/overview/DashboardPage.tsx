import FarmsIcon from "@/assets/icons/farms-icon.svg?react";
import RefreshIcon from "@/assets/icons/refresh-icon.svg?react";
import SuspendedIcon from "@/assets/icons/suspend-icon.svg?react";
import UserIcon from "@/assets/icons/users-icon.svg?react";
import { AppList, AppListItem } from "@/components/AppListItems";
import AppMetricsCard from "@/components/AppMetricsCard";
import { ErrorTable, LoadingTable } from "@/components/AppTableStates";
import PageHeader from "@/components/PageHeader";
import { Button } from "@/components/untitled-ui/base/buttons/button";
import { ProgressBar } from "@/components/untitled-ui/base/progress-indicators/progress-indicators";
import AppCardWrapper from "@/components/wrappers/AppCardWrapper";
import { useDashboard } from "@/hooks/useDashboard";
import "@/styles/pages/dashboard.css";

export default function DashboardPage() {

    const { data, isLoading, error, refetch } = useDashboard();

    const recentActs = data?.recentActivity
    const stats = data?.stats
    return (
        <>
            <PageHeader
                header="Greetings!" description="Here’s what’s happening across your network today."
                right={<Button color="secondary" iconLeading={RefreshIcon} onPress={refetch}>Refresh</Button>}
            ></PageHeader>

            {error ? (
                <ErrorTable message={`Error: ${error}`} ></ErrorTable>
            ) : isLoading ? (
                <LoadingTable></LoadingTable>
            ) : (
                <>
                    <div id="summary-cards-wrapper" className="card-container">
                        <AppMetricsCard
                            label="total farmers"
                            data={stats?.farmers ?? "ERROR"}
                            subtitle="vs last month"
                            icon={<UserIcon />}
                            color="amber"
                        />
                        <AppMetricsCard
                            label="Total farms"
                            data={stats?.totalFarms ?? "ERROR"}
                            subtitle="vs last month"
                            icon={<FarmsIcon />}
                            color="green"
                        />
                        <AppMetricsCard
                            label="Suspended accounts"
                            data={stats?.suspendedUsers ?? "ERROR"}
                            subtitle="vs last month"
                            icon={<SuspendedIcon />}
                            color="red"
                        />
                    </div>

                    <div id="system-activities-card" className="card-container">
                        <AppCardWrapper
                            className="activity-card"
                            header={{
                                title: "Recent activity",
                                description: "Latest activity across all users"
                            }}>
                            <AppList>
                                { // TODO might need to add a way to get the most important log
                                    recentActs && recentActs
                                        .slice(0, 3) // Limit to only 3
                                        .map((act) => {
                                            return <AppListItem
                                                label={act.title || ""}
                                                description={act.description || ""}
                                                right={act.timestamp} />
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
        </>
    )
}