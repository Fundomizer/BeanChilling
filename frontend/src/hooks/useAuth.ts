import { useCallback, useState } from 'react';
import { ApiError } from '../services/apiClient';
import { login as loginRequest } from '../services/auth/login';
import { signup as signupRequest } from '../services/auth/signup';
import { ApiErrorBody, SelfRegisterableRole } from '../types/AuthTypes';

/** Human copy for each error code the backend can send back. Falls back to
 * a generic message for anything else (a network failure, a 500, etc). */
const ERROR_MESSAGES: Record<string, string> = {
    invalid_credentials: 'Incorrect email or password.',
    account_suspended: 'This account has been suspended. Contact an administrator.',
    email_already_registered: 'An account with that email already exists.',
    validation_error: 'Please check the fields and try again.',
}

function toMessage(cause: unknown): string {
    if (cause instanceof ApiError) {
        const body = cause.body as ApiErrorBody | undefined
        if (body?.error && ERROR_MESSAGES[body.error]) return ERROR_MESSAGES[body.error]
    }
    return 'Something went wrong. Please try again.'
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
