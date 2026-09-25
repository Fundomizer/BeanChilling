import { useCallback, useState } from 'react';
import { describeApiError } from '../utils/apiErrorMessage';
import { login as loginRequest } from '../services/auth/login';
import { startOutboxSync } from '../services/offline/sync';
import { signup as signupRequest } from '../services/auth/signup';
import { SelfRegisterableRole } from '../types/AuthTypes';

/** Human copy for each non-validation error code the backend can send back.
 * "validation_error" is handled separately, from the backend's actual
 * field-level details (e.g. which field was too short) -- see
 * utils/apiErrorMessage.ts. */
const ERROR_MESSAGES: Record<string, string> = {
    invalid_credentials: 'Incorrect email or password.',
    account_suspended: 'This account has been suspended. Contact an administrator.',
    email_already_registered: 'An account with that email already exists.',
    too_many_attempts: 'Too many failed attempts. Wait a few minutes, then try again.',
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
        role: SelfRegisterableRole,
    ): Promise<boolean> => {
        setSubmitting(true)
        setError(null)
        try {
            await signupRequest(firstName, lastName, email, password, role)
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
