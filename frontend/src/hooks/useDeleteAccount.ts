import { useCallback, useState } from 'react';
import { describeApiError } from '../utils/apiErrorMessage';
import { deleteAccount as deleteAccountRequest } from '../services/user/getUserProfile';
import { signOut } from '../services/auth/session';

const ERROR_MESSAGES: Record<string, string> = {
    incorrect_password: 'Password is incorrect.',
    admin_account_not_deletable: 'Administrator accounts cannot be deleted here.',
}

/** Backs DeleteAccountScreen. On success the app signs out, which clears the
 * phone's copy of the session and any changes still waiting to upload. */
export function useDeleteAccount() {
    const [submitting, setSubmitting] = useState(false)
    const [error, setError] = useState<string | null>(null)

    const remove = useCallback(async (password: string): Promise<boolean> => {
        setSubmitting(true)
        setError(null)
        try {
            await deleteAccountRequest(password)
            signOut()
            return true
        } catch (cause) {
            setError(describeApiError(cause, ERROR_MESSAGES))
            return false
        } finally {
            setSubmitting(false)
        }
    }, [])

    return { remove, submitting, error }
}
