import { getJson, postJson, sendJson } from '../apiClient';

/**
 * Roasters' messages to farm owners. Roasters send one from a farm's page
 * without an account (POST /api/farms/<id>/inquiries); the owner reads them
 * under Profile > Inquiries (GET /api/inquiries).
 */

export type InquiryDto = {
    inquiry_id: number
    farm_id: number
    farm_name: string | null
    name: string
    contact: string
    message: string
    created_at: string
    read: boolean
}

export type Inquiry = {
    id: string
    farmName: string
    name: string
    contact: string
    message: string
    createdAt: string
    read: boolean
}

export type InquiryDraft = { name: string; contact: string; message: string }

export async function getInquiries(signal?: AbortSignal): Promise<Inquiry[]> {
    const dto = await getJson<InquiryDto[]>('/api/inquiries', signal)
    return (dto ?? []).map((row) => ({
        id: String(row.inquiry_id),
        farmName: row.farm_name ?? '',
        name: row.name,
        contact: row.contact,
        message: row.message,
        createdAt: row.created_at,
        read: row.read,
    }))
}

export async function markInquiryRead(id: string): Promise<void> {
    await sendJson(`/api/inquiries/${id}/read`, 'POST')
}

export async function deleteInquiry(id: string): Promise<void> {
    await sendJson(`/api/inquiries/${id}`, 'DELETE')
}

/** What's wrong with a draft before it's sent, keyed by field; empty when it can go. */
export function checkInquiry(draft: InquiryDraft): Partial<Record<keyof InquiryDraft, string>> {
    const problems: Partial<Record<keyof InquiryDraft, string>> = {}
    if (!draft.name.trim()) problems.name = 'Enter your name or your roastery.'
    if (draft.contact.trim().length < 3) problems.contact = 'Enter an email or phone number the owner can reply to.'
    if (!draft.message.trim()) problems.message = 'Write a short message.'
    return problems
}

export async function sendInquiry(farmId: string, draft: InquiryDraft): Promise<void> {
    await postJson(`/api/farms/${farmId}/inquiries`, {
        name: draft.name.trim(),
        contact: draft.contact.trim(),
        message: draft.message.trim(),
    })
}
