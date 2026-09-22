import { useCallback, useState } from 'react';
import { describeApiError } from '../utils/apiErrorMessage';
import { changePassword as changePasswordRequest } from '../services/user/getUserProfile';

/** Human copy for /api/users/me/password's one non-validation error code.
 * A too-short new password is handled generically, from the backend's own
 * field-level detail -- see utils/apiErrorMessage.ts. */
const ERROR_MESSAGES: Record<string, string> = {
    incorrect_password: 'Current password is incorrect.',
}

function toMessage(cause: unknown): string {
    return describeApiError(cause, ERROR_MESSAGES)
}

/** Backs ChangePasswordScreen: submitting/error state around the request,
 * same shape as useAuth() so the screen never touches ApiError directly. */
export function useChangePassword() {
    const [submitting, setSubmitting] = useState(false)
    const [error, setError] = useState<string | null>(null)

    const change = useCallback(async (currentPassword: string, newPassword: string): Promise<boolean> => {
        setSubmitting(true)
        setError(null)
        try {
            await changePasswordRequest(currentPassword, newPassword)
            return true
        } catch (cause) {
            setError(toMessage(cause))
            return false
        } finally {
            setSubmitting(false)
        }
    }, [])

    return { change, submitting, error }
}
