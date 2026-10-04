import { createElement, type Key, type ReactNode } from "react";
import { Button } from "./untitled-ui/base/buttons/button";
import { Dropdown } from "./untitled-ui/base/dropdown/dropdown";
import chevronDown from "@/assets/icons/chevorn-arrow-down.svg?react"

interface AppDropDownProps<T> {

    label: string;
    items: T[];
    /** 
     * Turns one item into its display text 
     */
    getItemLabel: (item: T) => string;
    /** 
     * Unique id per item; defaults to getItemLabel if your items don't need a separate key 
     */
    getItemKey?: (item: T) => string;
    selected?: T;
    onChange: (item: T) => void;
    /** 
     * When true (default), the button text becomes the selected item's label
     */
    showSelectedLabel?: boolean;
}

export default function AppDropDown<T>({
    label,
    items,
    getItemLabel,
    getItemKey,
    selected,
    onChange,
    showSelectedLabel = true,
}: AppDropDownProps<T>) {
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