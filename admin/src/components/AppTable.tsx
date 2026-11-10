import type { ReactNode } from "react";
import { useMemo, useState } from "react";
import { Table } from "./untitled-ui/application/table/table";
import { Input } from "./untitled-ui/base/input/input";


/**
 * Defines the columns in component {@link AppTable}.
 *
 * A column doesn't read data directly off the row — it's handed the full row object
 * (`item`) and decides for itself what to display via `render`.
 * Use the `render` propert to tell how the cell will render the data in it.
 * This is what lets
 * `AppTable` work with any data shape: one column might return a plain string, another
 * a formatted number, another a badge or button, all from the same row.
 *
 * @typeParam T - The row/item type this column belongs to (e.g. `user`, `activityLogs`).
 *
 * @example
 * ```tsx
 * const columns: AppTableColumn<user>[] = [
 *   { key: "name", label: "User", render: (u) => `${u.fname} ${u.lname}` },
 *   { key: "role", label: "Role", render: (u) => u.role },
 *   { key: "status", label: "Status", render: (u) => <StatusBadge status={u.status} /> },
 * ];
 * ```
 */
export interface AppTableColumn<T> {
    /**
    * Unique identifier for this column within the table.
    * Used as the React key for the header cell of the table.
    * Keep it unique across the table's columns
    */
    key: string;
    /**
     * Header text
     */
    label: string;
    /**
     * 
     * @param item The full row object for the current row. It tells how the row will render the content inside the cell
     * @returns Content to render inside the cell
     */
    render: (item: T) => ReactNode;
}

type SearchKey<T> = keyof T | ((item: T) => string);

interface AppTableProps<T> {
    /**
     * Accessible label for the table, passed through to the underlying `aria-label`.
     * Does not render on screen, it is only used by screen readers to describe the table's purpose.
     * Basically, a way to give some semantic on what the table is for
     */
    tableLabel: string;
    columns: AppTableColumn<T>[];
    items: T[];
    /**
     * Returns a unique ID of a row. Used as React's `key` for that row.
     * Should typically return the row's real id (e.g. `(user) => user.id`), not an array index,
     * so React can correctly track rows across re-renders, filtering, and sorting.
     *
     * @param item - The row to derive a key from.
     */
    getRowKey: (item: T) => string | number;
    /** 
     * Enables the built-in search box, matched against these fields (keys).
     * Omit to hide search entirely. 
     * The keys are the keys defined in the type or interface `T` 
     * or it can also be from a custom string derived from `T`
     */
    searchKeys?: SearchKey<T>[];
    /** Placeholder text for the search input. Defaults to `"Search..."`. Only shown when `searchKeys` is provided. */
    searchPlaceholder?: string;
    /** 
     * Extra filter controls (dropdowns, date pickers, etc.). 
     * A filter should own its own state, it will filter the `items` before the AppTable sees it.
     * These filter components are rendered after the search bar
     */
    filters?: ReactNode;
    /**
     * Placeholder for empty cells, defaults to rendering `<p>----</p>`
     */
    emptyCellPlaceholder?: ReactNode;
}

function TableFilterBar({ children }: { children: ReactNode }) {
    return <div className="flex shrink-0 flex-wrap items-center gap-3 border-b border-secondary px-6 py-4">{children}</div>;
}

/**
 * A generic, reusable data table with an optional built-in search box and a slot for
 * custom filter controls, wrapped in the app's standard card shell.
 *
 * `AppTable` doesn't know anything about the shape of your data,
 * so you have to define how the data is read by creating a {@link AppTableProps} object.
 * 
 * Additional filters, such as dropdowns, are expected to be handled by the parent
 * page (filters the `items` before passing them in); `AppTable` only renders the filter
 * controls you give it via the `filters` prop.
 *
 * @typeParam T - The type of each row in `items`.
 *
 * @param props - See {@link AppTableProps}.
 *
 * @example
 * Basic usage, no search or filters:
 * ```tsx
 * <AppTable
 *   tableLabel="Farms"
 *   columns={farmColumns}
 *   items={sampleFarms}
 *   getRowKey={(f) => f.id}
 * />
 * ```
 *
 * @example
 * With built-in search:
 * ```tsx
 * <AppTable
 *   tableLabel="Manage users"
 *   columns={userColumns}
 *   items={sampleUsers}
 *   getRowKey={(u) => u.id}
 *   searchKeys={[(u) => `${u.fname} ${u.lname}`]}
 *   searchPlaceholder="Search users..."
 * />
 * ```
 *
 * @example
 * With search and an external role filter (state lives in the parent page):
 * ```tsx
 * const [role, setRole] = useState<Role>("All");
 *
 * const filteredUsers = useMemo(
 *   () => (role === "All" ? sampleUsers : sampleUsers.filter((u) => u.role === role)),
 *   [role]
 * );
 *
 * <AppTable
 *   tableLabel="Manage users"
 *   columns={userColumns}
 *   items={filteredUsers}
 *   getRowKey={(u) => u.id}
 *   searchKeys={["fname", "lname"]}
 *   filters={
 *     <AppDropDown
 *       label="All roles"
 *       items={roleOptions}
 *       getItemLabel={(r) => (r === "All" ? "All roles" : r)}
 *       selected={role}
 *       onChange={setRole}
 *     />
 *   }
 * />
 * ```
 */
export function AppTable<T>({
    tableLabel,
    columns,
    items,
    getRowKey,
    searchKeys,
    searchPlaceholder = "Search...",
    filters,
    emptyCellPlaceholder = <p>----</p>,
}: AppTableProps<T>) {
    const [query, setQuery] = useState("");

    const searchedItems = useMemo(() => {
        if (!searchKeys || !query.trim()) return items;
        const q = query.toLowerCase();
        return items.filter((item) =>
            searchKeys.some((key) => {
                const value = typeof key === "function" ? key(item) : item[key];
                return String(value ?? "").toLowerCase().includes(q);
            })
        );
    }, [items, searchKeys, query]);

    const sortedItems = useMemo(() => searchedItems, [searchedItems]); // TODO: add default sorting later

    const hasFilterBar = Boolean(searchKeys) || Boolean(filters);

    return (
        <>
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
            <Table
                aria-label={tableLabel}
                containerClassname="max-h-[100%]"
            >
                <Table.Header>
                    {columns.map((column) => (
                        <Table.Head key={column.key} id={column.key} label={column.label} isRowHeader />
                    ))}
                </Table.Header>
                <Table.Body>
                    {sortedItems.map((item) => {
                        return < Table.Row key={getRowKey(item)} >
                            {
                                columns.map((column) => {
                                    return (
                                        <Table.Cell key={column.key}>
                                            <CellValue value={column.render(item)} placeholder={emptyCellPlaceholder} />
                                        </Table.Cell>
                                    )
                                })
                            }
                        </Table.Row>
                    })}
                </Table.Body>
            </Table>
        </ >
    );
}

function isEmptyValue(value: ReactNode): boolean {
    return value === null || value === undefined || value === false || (typeof value === "string" && value.trim() === "");
}

function CellValue({ value, placeholder }: { value: ReactNode; placeholder: ReactNode }) {
    return isEmptyValue(value) ? <span className="text-quaternary">{placeholder}</span> : <>{value}</>;
}