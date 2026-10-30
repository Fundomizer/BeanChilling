import { useCallback, useState } from 'react';
import { describeApiError } from '../utils/apiErrorMessage';
import { login as loginRequest } from '../services/auth/login';
import { startOutboxSync } from '../services/offline/sync';
import { signup as signupRequest } from '../services/auth/signup';

/** Human copy for each non-validation error code the backend can send back.
 * "validation_error" is handled separately, from the backend's actual
 * field-level details (e.g. which field was too short) -- see
 * utils/apiErrorMessage.ts. */
const ERROR_MESSAGES: Record<string, string> = {
    invalid_credentials: 'Wrong email or password. Check them and try again.',
    account_suspended: 'This account has been suspended. Contact an administrator.',
    email_already_registered: 'An account with that email already exists.',
    too_many_attempts: 'Too many failed attempts. Wait a few minutes, then try again.',
    // An account made when roasters could sign up: there is nothing to sign in to now
    roaster_accounts_removed: "Coffee roasters don't need an account. Use Browse as guest to see every farm.",
}

function toMessage(cause: unknown): string {
    return describeApiError(cause, ERROR_MESSAGES)
}

/**
 * Wraps login/signup with the loading/error state screens need, matching
 * the useUserProfile() pattern -- screens call these and read `submitting`/
 * `error`, they never touch ApiError or the services directly.
 */
export function useAuth() {
    const [submitting, setSubmitting] = useState(false)
    const [error, setError] = useState<string | null>(null)

    const login = useCallback(async (email: string, password: string, rememberMe: boolean): Promise<boolean> => {
        setSubmitting(true)
        setError(null)
        try {
            await loginRequest(email, password, rememberMe)
            // Anything this account saved offline before signing out uploads now
            startOutboxSync()
            return true
        } catch (cause) {
            setError(toMessage(cause))
            return false
        } finally {
            setSubmitting(false)
        }
    }, [])

    const signup = useCallback(async (
        firstName: string,
        lastName: string,
        email: string,
        password: string,
    ): Promise<boolean> => {
        setSubmitting(true)
        setError(null)
        try {
            await signupRequest(firstName, lastName, email, password, "farm_owner")
            return true
        } catch (cause) {
            setError(toMessage(cause))
            return false
        } finally {
            setSubmitting(false)
        }
    }, [])

    return { login, signup, submitting, error }
}
