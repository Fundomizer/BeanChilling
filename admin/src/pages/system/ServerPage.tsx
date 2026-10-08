import activityIcon from "@/assets/icons/activity-icon.svg?react";
import clockIcon from "@/assets/icons/clock-icon.svg?react";
import cpuIcon from "@/assets/icons/cpu-icon.svg?react";
import databaseIcon from "@/assets/icons/database-icon.svg?react";
import { AppList, AppListItem } from "@/components/AppListItems";
import AppMetricsCard from "@/components/AppMetricsCard";
import { LiveServerLogs } from "@/components/LiveServerLogs";
import PageHeader from "@/components/PageHeader";
import type { BadgeColors } from "@/components/untitled-ui/base/badges/badge-types";
import { Badge } from "@/components/untitled-ui/base/badges/badges";
import { Button } from "@/components/untitled-ui/base/buttons/button";
import { ProgressBar } from "@/components/untitled-ui/base/progress-indicators/progress-indicators";
import AppCardWrapper from "@/components/wrappers/AppCardWrapper";
import { sampleApiStatuses, sampleLogs, sampleServerHealth } from "@/services/sampleData";
import type { APIStatus, LogLine } from "@/types/system";
import { createElement, useState } from "react";

export default function ServerPage() {

    const [cpuLoad, setCpuLoad] = useState<number>(sampleServerHealth.cpuLoad);
    const [memoryUsage, setMemoryUsage] = useState<number>(sampleServerHealth.memoryUsage);
    const [maxMemory, setMaxMemory] = useState<number>(sampleServerHealth.maxMemory);
    const [storageUsage, setStorageUsage] = useState<number>(sampleServerHealth.storageUsed);
    const [maxStorage, setMaxStorage] = useState<number>(sampleServerHealth.maxStorage);
    const [uptime, setUptime] = useState<string | number | Date>(sampleServerHealth.uptime);
    const [apiStatus, setApiStatus] = useState<APIStatus[]>(sampleApiStatuses);
    const [logLines, setLogLines] = useState<LogLine[]>(sampleLogs);

    return (
        <>
            <PageHeader header="Server health" description="Live infrastructure performance and diagnostic logs."></PageHeader>
            <div className="card-container">
                <AppMetricsCard
                    label="CPU load" data={`${cpuLoad}%`}
                    icon={createElement(cpuIcon)}
                    subtitle={<ProgressBar min={0} max={100} value={cpuLoad}></ProgressBar>}
                />
                <AppMetricsCard
                    label="Memory"
                    data={`${memoryUsage}/${maxMemory}GB`}
                    icon={createElement(activityIcon)}
                    subtitle={<ProgressBar min={0} max={maxMemory} value={memoryUsage}></ProgressBar>}
                />
                <AppMetricsCard
                    label="Storage"
                    data={`${storageUsage}/${maxStorage}GB`}
                    icon={createElement(databaseIcon)}
                    subtitle={<ProgressBar min={0} max={maxStorage} value={storageUsage}></ProgressBar>}
                />
                <AppMetricsCard
                    label="Uptime"
                    data={`${uptime} Days`}
                    icon={createElement(clockIcon)}
                />
            </div>
            <div>
                <AppCardWrapper header={{
                    title: "API services",
                    description: "Current status and response time",
                    right: <Button color="secondary">Run Check</Button>
                }}>
                    <AppList>

                        {apiStatus && apiStatus.map((api) => {

                            let color: BadgeColors = "warning"
                            switch (api.status) {
                                case "Offline":
                                    color = "error"
                                    break;
                                case "Operational":
                                    color = "success"
                            }

                            return <AppListItem key={api.id} label={`${api.name}`} right={
                                <div className="flex gap-3">
                                    <Badge color={color}>{api.status}</Badge>
                                    <p>{api.speed}</p>
                                </div>
                            }></AppListItem>
                        })
                        }
                    </AppList>
                </AppCardWrapper>
            </div>
            <div>
                <AppCardWrapper header={{ title: "Live server logs", description: "Streaming from production", right: <Badge color="success">Live</Badge> }}>
                    <LiveServerLogs lines={logLines} />
                </AppCardWrapper>
            </div>
        </>
    )
}