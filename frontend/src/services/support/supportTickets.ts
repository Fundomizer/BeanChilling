import { sendJson } from '../apiClient';

/**
 * Submits a Help & Support request (thesis Figure 26/41: a title and a
 * description of the issue). Write side only for now -- there's no screen
 * that reads these back yet, same as ActivityLog before the Activity Logs
 * screens existed.
 */
export async function submitSupportTicket(title: string, description: string): Promise<void> {
    await sendJson('/api/support-tickets', 'POST', { title, description })
}
