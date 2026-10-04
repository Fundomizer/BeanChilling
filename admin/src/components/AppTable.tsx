import type { ReactNode } from "react";
import { useMemo, useState } from "react";
import { Table } from "./untitled-ui/application/table/table";
import AppCardWrapper from "@/components/wrappers/AppCardWrapper";
import { Input } from "./untitled-ui/base/input/input";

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
    /** Enables the built-in search box, matched against these fields. Omit to hide search entirely. */
    searchKeys?: (keyof T)[];
    searchPlaceholder?: string;
    /** Extra filter controls (dropdowns, date pickers). Each owns its own state and filters `items` before AppTable sees it, so these just render next to search. */
    filters?: ReactNode;
}

function TableFilterBar({ children }: { children: ReactNode }) {
    return <div className="flex flex-wrap items-center gap-3 border-b border-secondary px-6 py-4">{children}</div>;
}

export function AppTable<T>({
    tableLabel,
    columns,
    items,
    getRowKey,
    searchKeys,
    searchPlaceholder = "Search...",
    filters,
}: AppTableProps<T>) {
    const [query, setQuery] = useState("");

    const searchedItems = useMemo(() => {
        if (!searchKeys || !query.trim()) return items;
        const q = query.toLowerCase();
        return items.filter((item) => searchKeys.some((key) => String(item[key] ?? "").toLowerCase().includes(q)));
    }, [items, searchKeys, query]);

    const sortedItems = useMemo(() => searchedItems, [searchedItems]); // TODO: add default sorting later

    const hasFilterBar = Boolean(searchKeys) || Boolean(filters);

    return (
        <AppCardWrapper>
            {hasFilterBar && (
                <TableFilterBar>
                    {searchKeys && (
                        <Input
                            className="max-w-xs"
                            placeholder={searchPlaceholder}
                            value={query}
                            onChange={setQuery}
                        />
                    )}
                    {filters}
                </TableFilterBar>
            )}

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