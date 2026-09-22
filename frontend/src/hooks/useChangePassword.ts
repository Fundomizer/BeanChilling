import { useCallback, useState } from 'react';
import { ApiError } from '../services/apiClient';
import { changePassword as changePasswordRequest } from '../services/user/getUserProfile';

/** Human copy for each error code /api/users/me/password can send back,
 * matching useAuth.ts's convention. */
const ERROR_MESSAGES: Record<string, string> = {
    incorrect_password: 'Current password is incorrect.',
    validation_error: 'New password must be at least 8 characters.',
}

function toMessage(cause: unknown): string {
    if (cause instanceof ApiError) {
        const body = cause.body as { error?: string } | undefined
        if (body?.error && ERROR_MESSAGES[body.error]) return ERROR_MESSAGES[body.error]
    }
    return 'Something went wrong. Please try again.'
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
