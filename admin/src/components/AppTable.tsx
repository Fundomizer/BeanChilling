import type { activityLogs } from "@/types/logs";
import { Table } from "./untitled-ui/application/table/table";
import { useMemo } from "react";
import AppCardWrapper from "./wrappers/AppCardWrapper";

type AppTableProps = {
    tableLabel: string;
    headers: string[];
    items: activityLogs[]
}

export default function AppTable({ tableLabel, headers, items }: AppTableProps) {

    const sortedItems = useMemo(() => {

    }, [items]);

    return (
        <AppCardWrapper>
            <Table aria-label={tableLabel}>
                <Table.Header>
                    {
                        headers &&
                        headers.map((head) => {
                            return (
                                <Table.Head id={head} label={head} isRowHeader={true} />
                            )
                        })
                    }
                </Table.Header>
                <Table.Body>
                    {items && items.map((item, index) =>
                        <Table.Row key={index}>
                            {
                                Object.keys(item).map((key, index) =>
                                    <Table.Cell key={index}>{item[key as keyof activityLogs]}</Table.Cell>
                                )
                            }
                        </Table.Row>
                    )
                    }
                </Table.Body>
            </Table>
        </AppCardWrapper>
    )

}