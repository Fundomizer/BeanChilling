export function formatRelativeTime(date: string, time: string): string {
    const timestamp = new Date(`${date}T${time.replace(" UTC", "Z")}`);
    const diffMs = Date.now() - timestamp.getTime();
    const diffMin = Math.round(diffMs / 60000);

    if (diffMin < 1) return "Just now";
    if (diffMin < 60) return `${diffMin} min ago`;

    const diffHr = Math.round(diffMin / 60);
    if (diffHr < 24) return `${diffHr} hr${diffHr === 1 ? "" : "s"} ago`;

    const diffDays = Math.round(diffHr / 24);
    return `${diffDays} day${diffDays === 1 ? "" : "s"} ago`;
}