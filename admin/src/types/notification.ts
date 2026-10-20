export interface Notification {
    id: string,
    title: string,
    description: string,
    notificationType: NotificationType,
    date: string,
    time: string,
}

export type NotificationType = "Security" | "User management" | "Farm activity" | "System";