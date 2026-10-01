// components/AppList.tsx
import { cx } from "@/utils/cx";
import type { ReactNode } from "react";

interface AppListItemProps {
    icon?: ReactNode;
    label: string;
    description?: string;
    right?: ReactNode;
    className?: string;
}

export function AppListItem({ icon, label, description, right, className }: AppListItemProps) {
    return (
        <li className={cx("flex items-center gap-3 px-6 py-4", className)}>
            {icon && (
                <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-secondary text-tertiary">
                    {icon}
                </div>
            )}
            <div className="min-w-0 flex-1">
                <p className="truncate text-sm font-semibold text-primary">{label}</p>
                {description && <p className="truncate text-sm text-tertiary">{description}</p>}
            </div>
            {right && <div className="shrink-0 text-sm text-tertiary">{right}</div>}
        </li>
    );
}

interface AppListProps {
    children: ReactNode;
    className?: string;
}

/** Wraps a set of AppListItem rows with dividers between them, matching AppCardWrapper's border tokens. */
export function AppList({ children, className }: AppListProps) {
    return <ul className={cx("flex flex-col divide-y divide-secondary", className)}>{children}</ul>;
}