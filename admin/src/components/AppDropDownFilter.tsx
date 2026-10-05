import chevronDown from "@/assets/icons/chevorn-arrow-down.svg?react";
import { type Key } from "react";
import { Button } from "./untitled-ui/base/buttons/button";
import { Dropdown } from "./untitled-ui/base/dropdown/dropdown";

interface AppDropDownPropsFilter<T> {

    /**
     * Default display text when nothing is selected. 
     * Only works if `showSelectedLabel` is `false`.
     * When something is selected and `showSelectedLabel` is `true`,
     * the button shows the selected item's label instead of this value.
     */
    label: string;
    /**
     * List of selectable items in the dropdown menu.
     */
    items: T[];
    /**
     * Turns one item into its display text, both for the menu's list of options and
     * for the trigger button when that item is selected (see `showSelectedLabel`).
     *
     * @param item - One entry from `items`.
     *
     * @example
     * ```tsx
     * // Plain string union: label is just the value itself
     * getItemLabel={(role) => role}
     *
     * // Object items: value and label differ
     * getItemLabel={(option) => option.label}
     * ```
     */
    getItemLabel: (item: T) => string;

    /**
     * Returns a unique identifier for an item, used internally to match the menu
     * selection event back to the corresponding item in `items`.
     *
     * Defaults to `getItemLabel` when omitted.
     *
     * @param item - One entry from `items`.
     * @returns A string uniquely identifying that item among all `items`.
     */
    getItemKey?: (item: T) => string;
    /**
     * The currently selected item, if any.
     * Use this to control the selected item from outside of the component.
     * Note that it doesn't track its own selection state, 
     * so the parent is responsible for storing this and updating it via `onChange`.
     */
    selected?: T;
    onChange: (item: T) => void;
    /** 
     * When true (default), the button text becomes the selected item's label
     * @default true
     */
    showSelectedLabel?: boolean;
}

/**
 * A generic single-select dropdown
 *
 * Built as a thin, typed wrapper over Untitled UI's `Dropdown` (menu + popover), so it
 * can be reused for any selectable data.
 * 
 * Selection state is controlled by the parent via `selected`/`onChange`, not managed
 * internally, so it composes cleanly with other components, such as `AppTable`'s `filters` slot.
 *
 * @typeParam T - The type of each selectable item.
 *
 * @param props - See {@link AppDropDownProps}.
 *
 * @example
 * Simple string-union filter (role):
 * ```tsx
 * type Role = "All" | "Farmer" | "Roaster" | "Admin";
 * const roleOptions: Role[] = ["All", "Farmer", "Roaster", "Admin"];
 *
 * const [role, setRole] = useState<Role>("All");
 *
 * <AppDropDown
 *   label="All roles"
 *   items={roleOptions}
 *   getItemLabel={(r) => (r === "All" ? "All roles" : r)}
 *   selected={role}
 *   onChange={setRole}
 * />
 * ```
 *
 * @example
 * Object items where value and label differ (date range):
 * ```tsx
 * interface DateRangeOption {
 *   value: "7d" | "30d" | "90d";
 *   label: string;
 * }
 *
 * const dateRangeOptions: DateRangeOption[] = [
 *   { value: "7d", label: "Last 7 days" },
 *   { value: "30d", label: "Last 30 days" },
 *   { value: "90d", label: "Last 90 days" },
 * ];
 *
 * const [range, setRange] = useState<DateRangeOption>(dateRangeOptions[1]);
 *
 * <AppDropDown
 *   label="Last 30 days"
 *   items={dateRangeOptions}
 *   getItemLabel={(o) => o.label}
 *   getItemKey={(o) => o.value}
 *   selected={range}
 *   onChange={setRange}
 * />
 * ```
 *
 * @example
 * Used as an `AppTable` filter:
 * ```tsx
 * <AppTable
 *   tableLabel="Manage users"
 *   columns={userColumns}
 *   items={filteredUsers}
 *   getRowKey={(u) => u.id}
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
export default function AppDropDownFilters<T>({
    label,
    items,
    getItemLabel,
    getItemKey,
    selected,
    onChange,
    showSelectedLabel = true,
}: AppDropDownPropsFilter<T>) {
    const keyOf = getItemKey ?? getItemLabel;
    const buttonLabel = selected && showSelectedLabel ? getItemLabel(selected) : label;
    function handleAction(key: Key) {
        const match = items.find((item) => keyOf(item) === key);
        if (match) onChange(match);
    }

    return (
        <Dropdown.Root>
            <Button
                color="secondary"
                size="sm"
                iconTrailing={chevronDown}>{buttonLabel}</Button>

            <Dropdown.Popover>
                <Dropdown.Menu onAction={handleAction}>
                    {items.map((item) => (
                        <Dropdown.Item key={keyOf(item)} id={keyOf(item)}>
                            {getItemLabel(item)}
                        </Dropdown.Item>
                    ))}
                </Dropdown.Menu>
            </Dropdown.Popover>
        </Dropdown.Root>
    );
}