import type { NotificationType } from "@/types/notification";
import shieldIcon from "@/assets/icons/shield-icon.svg?react"
import usersIcon from "@/assets/icons/users-icon.svg?react"
import farmIcon from "@/assets/icons/farms-icon.svg?react"
import gearIcon from "@/assets/icons/gear-icon.svg?react"
import type { FC } from "react";

export const notificationIcons: Record<NotificationType, FC<{ className?: string }>> = {
    "Security": shieldIcon,
    "User management": usersIcon,
    "Farm activity": farmIcon,
    "System": gearIcon,
};