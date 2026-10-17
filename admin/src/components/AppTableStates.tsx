import type { ReactNode } from "react";
import { AlertTriangle, Inbox01 } from "@untitledui/icons";
import { Button } from "./untitled-ui/base/buttons/button";
import { cx } from "@/utils/cx";
import WowSuchEmpty from "@/assets/wow-such-empty.svg?react"

interface StatePanelProps {
    icon: ReactNode;
    message: ReactNode;
    description?: ReactNode;
    action?: ReactNode;
    role?: "alert" | "status";
    className?: string;
}

function StatePanel({ icon, message, description, action, role, className }: StatePanelProps) {
    return (
        <div
            role={role}
            className={cx("flex flex-col items-center justify-center gap-3 px-6 py-16 text-center", className)}
        >
            {icon}
            <p className="text-md font-semibold text-primary">{message}</p>
            {description && <p className="max-w-sm text-sm text-tertiary">{description}</p>}
            {action}
        </div>
    );
}

/** A refresh/retry button, shown only when a handler is given. */
function ActionButton({
    onPress,
    label,
    className,
}: {
    onPress?: () => void;
    label: ReactNode;
    className?: string;
}) {
    if (!onPress) return null;
    return (
        <Button color="secondary" className={className} onPress={onPress}>
            {label}
        </Button>
    );
}

function Spinner({ className }: { className?: string }) {
    return (
        <svg
            className={cx("size-10 animate-spin text-fg-quaternary", className)}
            viewBox="0 0 24 24"
            fill="none"
            aria-hidden="true"
        >
            <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
            <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8v4a4 4 0 00-4 4H4z" />
        </svg>
    );
}

type ErrorTableProps = {
    message: string;
    /** Runs when the button is pressed. Omit to hide the button. */
    onPress?: () => void;
    /** Button content. Defaults to "Try again". */
    buttonLabel?: ReactNode;
    /** Extra class for the button. */
    buttonClass?: string;
    /** Extra class for the outer container. */
    className?: string;
};

export function ErrorTable({ message, onPress, buttonLabel = "Try again", buttonClass, className }: ErrorTableProps) {
    return (
        <StatePanel
            role="alert"
            className={className}
            // ===== ICON SLOT: swap for your own <img> if you prefer =====
            icon={<AlertTriangle className="size-12 text-fg-error-secondary" />}
            message={message}
            action={<ActionButton onPress={onPress} label={buttonLabel} className={buttonClass} />}
        />
    );
}

type LoadingTableProps = {
    message?: string;
    className?: string;
};

export function LoadingTable({ message = "Loading...", className }: LoadingTableProps) {
    return (
        <StatePanel
            role="status"
            className={className}
            // ===== SPINNER SLOT: replace <Spinner /> with an <img> or GIF if you prefer =====
            icon={<Spinner />}
            message={message}
        />
    );
}

type EmptyTableProps = {
    message?: string;
    description?: string;
    /** Runs when the button is pressed. Omit to hide the button. */
    onPress?: () => void;
    buttonLabel?: ReactNode;
    buttonClass?: string;
    className?: string;
};

export function EmptyTable({
    message = "Wow, such empty",
    description,
    onPress,
    buttonLabel = "Refresh",
    buttonClass,
    className,
}: EmptyTableProps) {
    return (
        <StatePanel
            className={className}
            icon={<WowSuchEmpty className="w-24 h-24"></WowSuchEmpty>}
            message={message}
            description={description}
            action={<ActionButton onPress={onPress} label={buttonLabel} className={buttonClass} />}
        />
    );
}