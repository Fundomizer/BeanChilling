import { ApiError, ServerUnreachableError } from '../services/apiClient';

/** For any request that never reached the server. */
export const OFFLINE_MESSAGE = "Can't reach the server. Check your connection and try again.";

/**
 * Every field name any backend schema validates, mapped to what the form
 * actually calls it. Falls back to a de-underscored, capitalized version of
 * the raw field name for anything not listed here, so a new backend field
 * never shows a blank or raw snake_case label.
 */
const FIELD_LABELS: Record<string, string> = {
    first_name: 'First name',
    last_name: 'Last name',
    email: 'Email',
    password: 'Password',
    current_password: 'Current password',
    new_password: 'New password',
    type: 'Role',
    name: 'Name',
    farm_id: 'Farm',
    address: 'Address',
    farming_practices: 'Farming practices',
    permissions: 'Roaster access',
    coordinates: 'Location',
    harvest_date: 'Harvest date',
    quantity: 'Quantity',
    unit: 'Unit',
    quality_grade: 'Quality grade',
    harvest_method: 'Harvest method',
    selling_price: 'Selling price',
    notes: 'Notes',
    date_planted: 'Date planted',
    lat: 'Location',
    lng: 'Location',
    tree_photo_path: 'Tree photo',
    leaf_photo_path: 'Leaf photo',
    phone_number: 'Phone number',
    city_province: 'City/Province',
    title: 'Title',
    description: 'Description',
};

function friendlyField(key: string): string {
    return FIELD_LABELS[key] ?? key.replace(/_/g, ' ').replace(/^./, (c) => c.toUpperCase());
}

/**
 * Turns the backend's `{field: [messages]}` validation details into one
 * readable line, e.g. "Password: Length must be between 8 and 128." --
 * joins every field that failed, so the user can fix everything in one pass
 * instead of one error at a time. A field can carry more than one message
 * (e.g. the farm form's roaster-access field names every bad email), so
 * every message for a field is kept, not just the first.
 */
export function describeValidationDetails(details: Record<string, string[]>): string {
    return Object.entries(details)
        .filter(([, messages]) => messages?.length)
        .map(([field, messages]) => `${friendlyField(field)}: ${messages.join(' ')}`)
        .join(' ');
}

/**
 * The standard way to turn a failed request into copy a user can act on.
 * `validation_error` is always read from the backend's actual field-level
 * details -- never worth a generic "check the fields" line when the server
 * already said exactly what's wrong. `codeMessages` covers this call's own
 * domain-specific codes (e.g. "incorrect_password"); anything else falls
 * back to `fallback`.
 */
export function describeApiError(
    cause: unknown,
    codeMessages: Record<string, string> = {},
    fallback = 'Something went wrong. Please try again.',
): string {
    if (cause instanceof ServerUnreachableError) return OFFLINE_MESSAGE;
    if (cause instanceof ApiError) {
        const body = cause.body as { error?: string; details?: Record<string, string[]> } | undefined
        if (body?.error === 'validation_error' && body.details) {
            const detail = describeValidationDetails(body.details);
            if (detail) return detail;
        }
        if (body?.error && codeMessages[body.error]) return codeMessages[body.error];
    }
    return fallback;
}
