import { AppTable, type AppTableColumn } from "@/components/AppTable";
import PageHeader from "@/components/PageHeader";
import { Button } from "@/components/untitled-ui/base/buttons/button";
import { useMemo, useState } from "react";
import AppDropDown from "@/components/AppDropDownFilter";
import AppCardWrapper from "@/components/wrappers/AppCardWrapper";
import type { BadgeColors } from "@/components/untitled-ui/base/badges/badge-types";
import { Badge } from "@/components/untitled-ui/base/badges/badges";
import { sampleServerErrors } from "@/services/sampleData";
import type { ServerErrors } from "@/types/system";

type SeverityFilter = "All" | "Critical" | "Warning";
const severityOptions: SeverityFilter[] = ["All", "Critical", "Warning"];

type DateRangeOption = { value: "7d" | "30d" | "90d"; label: string };
const dateRangeOptions: DateRangeOption[] = [
    { value: "7d", label: "Last 7 days" },
    { value: "30d", label: "Last 30 days" },
    { value: "90d", label: "Last 90 days" },
];

export default function ServerErrorsPage() {
    const [serverErrors, setServerErrors] = useState<ServerErrors[]>(sampleServerErrors);
    const [severity, setSeverity] = useState<SeverityFilter>("All");
    const [dateRange, setDateRange] = useState<DateRangeOption>(dateRangeOptions[1]);

    const filteredErrors = useMemo(
        () => (severity === "All" ? serverErrors : serverErrors.filter((e) => e.severity === severity)),
        [serverErrors, severity]
    );
    // TODO: actually filter by dateRange once errors carry a real timestamp to compare against,
    // rather than separate date/time strings.

    const serverErrorColumns: AppTableColumn<ServerErrors>[] = [
        {
            key: "severity",
            label: "Severity",
            render: (e) => {
                const color: BadgeColors = e.severity === "Critical" ? "error" : "warning";
                return <Badge color={color}>{e.severity}</Badge>;

            },
        },
        { key: "error", label: "Error", render: (e) => e.error },
        { key: "service", label: "Service", render: (e) => e.service },
        { key: "occurrences", label: "Occurrences", render: (e) => e.occurences },
        { key: "dateTime", label: "Date & Time", render: (e) => `${e.date} ${e.time}` },
    ];

    function handleRefresh() {
        // TODO: refetch server errors
    }

    return (
        <>
            <PageHeader
                header="Server Errors"
                description="Monitor and investigate application and infrastructure errors."
                right={<Button color="secondary" onPress={handleRefresh}>Refresh</Button>}
            />
            <AppCardWrapper>
                <AppTable
                    tableLabel="Server errors"
                    columns={serverErrorColumns}
                    getRowKey={(e) => e.id}
                    items={filteredErrors}
                    searchKeys={["error", "service"]}
                    searchPlaceholder="Search records..."
                    filters={
                        <>
                            <AppDropDown
                                label="All severities"
                                items={severityOptions}
                                getItemLabel={(s) => (s === "All" ? "All severities" : s)}
                                selected={severity}
                                onChange={setSeverity}
                            />
                            <AppDropDown
                                label="Last 30 days"
                                items={dateRangeOptions}
                                getItemLabel={(o) => o.label}
                                getItemKey={(o) => o.value}
                                selected={dateRange}
                                onChange={setDateRange}
                            />
                        </>
                    }
                />
            </AppCardWrapper>
        </>
    );
}