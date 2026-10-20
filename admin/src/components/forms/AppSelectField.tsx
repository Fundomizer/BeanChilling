import { ChevronDown } from "@untitledui/icons";
import { Button, ListBox, ListBoxItem, Popover, Select, SelectValue } from "react-aria-components";
import { Label } from "@/components/untitled-ui/base/input/label";
import { cx } from "@/utils/cx";

export interface SelectOption {
    id: string;
    label: string;
}

interface AppSelectFieldProps {
    name: string;
    label: string;
    options: SelectOption[];
    defaultSelectedKey?: string;
    placeholder?: string;
    isRequired?: boolean;
    isDisabled?: boolean;
    className?: string;
}

export default function AppSelectField({
    name,
    label,
    options,
    defaultSelectedKey,
    placeholder = "Select...",
    isRequired,
    isDisabled,
    className,
}: AppSelectFieldProps) {
    return (
        <Select
            name={name}
            defaultSelectedKey={defaultSelectedKey}
            placeholder={placeholder}
            isRequired={isRequired}
            isDisabled={isDisabled}
            className={cx("flex flex-col gap-1.5", className)}
        >
            <Label>{label}</Label>
            <Button className="flex w-full items-center justify-between gap-2 rounded-lg bg-primary px-3 py-2 text-md text-primary shadow-xs ring-1 ring-primary outline-hidden ring-inset focus-visible:ring-2 focus-visible:ring-brand disabled:cursor-not-allowed disabled:opacity-50">
                <SelectValue className="truncate data-[placeholder]:text-placeholder" />
                <ChevronDown className="size-4 shrink-0 text-fg-quaternary" aria-hidden="true" />
            </Button>
            <Popover className="w-(--trigger-width) rounded-lg bg-primary shadow-lg ring-1 ring-secondary_alt">
                <ListBox className="max-h-60 overflow-auto p-1 outline-hidden">
                    {options.map((option) => (
                        <ListBoxItem
                            key={option.id}
                            id={option.id}
                            className="cursor-default rounded-md px-3 py-2 text-md text-primary outline-hidden data-[focused]:bg-secondary data-[selected]:font-semibold"
                        >
                            {option.label}
                        </ListBoxItem>
                    ))}
                </ListBox>
            </Popover>
        </Select>
    );
}