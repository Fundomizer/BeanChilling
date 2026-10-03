import { useMemo } from "react";
import type { ReactNode } from "react";
import { Table } from "./untitled-ui/application/table/table";
import AppCardWrapper from "./wrappers/AppCardWrapper";

export interface AppTableColumn<T> {
    key: string;
    label: string;
    render: (item: T) => ReactNode;
}

interface AppTableProps<T> {
    tableLabel: string;
    columns: AppTableColumn<T>[];
    items: T[];
    getRowKey: (item: T) => string;
}

export function AppTable<T>({ tableLabel, columns, items, getRowKey }: AppTableProps<T>) {
    const sortedItems = useMemo(() => items, [items]); // TODO add default sorting later on. This is a placeholder for now 

    return (
        <AppCardWrapper>
            <Table aria-label={tableLabel}>
                <Table.Header>
                    {columns.map((column) => (
                        <Table.Head key={column.key} id={column.key} label={column.label} isRowHeader />
                    ))}
                </Table.Header>
                <Table.Body>
                    {sortedItems.map((item) => (
                        <Table.Row key={getRowKey(item)}>
                            {columns.map((column) => (
                                <Table.Cell key={column.key}>{column.render(item)}</Table.Cell>
                            ))}
                        </Table.Row>
                    ))}
                </Table.Body>
            </Table>
        </AppCardWrapper>
    );
}