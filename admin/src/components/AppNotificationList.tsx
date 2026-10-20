import { cx } from "@/utils/cx";
import type { ReactNode } from "react";
import DotsHorizontal from "@/assets/icons/dots-horizontal.svg?react";
import { notificationIcons } from "@/constants/notificationIcons";
import type { Notification, NotificationType } from "@/types/notification";
import { formatRelativeTime } from "@/utils/formatRelativeTime";
import type { BadgeColors } from "./untitled-ui/base/badges/badge-types";
import { Badge } from "./untitled-ui/base/badges/badges";

interface NotificationTypeStyle {
    badgeColor: BadgeColors;
    iconBg: string;
    iconColor: string;
}

const typeStyles: Record<NotificationType, NotificationTypeStyle> = {
    "Security": { badgeColor: "error", iconBg: "bg-red-50", iconColor: "text-red-600" },
    "User management": { badgeColor: "warning", iconBg: "bg-yellow-50", iconColor: "text-yellow-600" },
    "Farm activity": { badgeColor: "success", iconBg: "bg-green-50", iconColor: "text-green-600" },
    "System": { badgeColor: "blue", iconBg: "bg-blue-50", iconColor: "text-blue-600" },
};

const fallbackStyle: NotificationTypeStyle = {
    badgeColor: "gray",
    iconBg: "bg-secondary",
    iconColor: "text-tertiary",
};

interface AppNotificationListItemProps {
    type: NotificationType;
    title: string;
    description: string;
    recency: string;
    /** Overrides the icon that's otherwise picked automatically from `type` via `notificationIcons`. */
    icon?: ReactNode;
    onMenuClick?: () => void;
    className?: string;
}

export function AppNotificationListItem({
    type,
    title,
    description,
    recency,
    icon,
    onMenuClick,
    className,
}: AppNotificationListItemProps) {
    const style = typeStyles[type] ?? fallbackStyle;
    const DefaultIcon = notificationIcons[type];
    const resolvedIcon = icon ?? (DefaultIcon && <DefaultIcon />);

    return (
        <li className={cx("flex items-start gap-3 px-6 py-4", className)}>
            {resolvedIcon && (
                <div className={cx("flex h-10 w-10 shrink-0 items-center justify-center rounded-xl", style.iconBg, style.iconColor)}>
                    {resolvedIcon}
                </div>
            )}
            <div className="min-w-0 flex-1">
                <div className="flex items-center gap-2">
                    <Badge color={style.badgeColor}>{type}</Badge>
                    <span className="text-xs text-quaternary">{recency}</span>
                </div>
                <p className="mt-1 text-sm font-semibold text-primary">{title}</p>
                <p className="mt-0.5 text-sm text-tertiary">{description}</p>
            </div>
            {onMenuClick && (
                <button
                    type="button"
                    onClick={onMenuClick}
                    aria-label="More options"
                    className="shrink-0 rounded-md p-1.5 text-quaternary hover:bg-secondary hover:text-secondary"
                >
                    <DotsHorizontal className="h-4 w-4" />
                </button>
            )}
        </li>
    );
}

interface AppNotificationListProps {
    className?: string;
    /** Renders directly from raw notification data. Icon and recency are derived automatically. */
    items?: Notification[];
    onItemMenuClick?: (notification: Notification) => void;
    /** Manual composition — use instead of `items` when a row needs custom content. */
    children?: ReactNode;
}

export function AppNotificationList({ className, items, onItemMenuClick, children }: AppNotificationListProps) {
    return (
        <ul className={cx("flex flex-col divide-y divide-secondary", className)}>
            {items
                ? items.map((notif) => (
                    <AppNotificationListItem
                        key={notif.id}
                        type={notif.notificationType}
                        title={notif.title}
                        description={notif.description}
                        recency={formatRelativeTime(notif.date, notif.time)}
                        onMenuClick={onItemMenuClick ? () => onItemMenuClick(notif) : undefined}
                    />
                ))
                : children}
        </ul>
    );
}