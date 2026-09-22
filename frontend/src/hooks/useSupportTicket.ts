import { useCallback, useState } from 'react';
import { submitSupportTicket } from '../services/support/supportTickets';
import { describeApiError } from '../utils/apiErrorMessage';

/** Backs HelpSupportScreen: submitting/error state around the request,
 * same shape as useAuth()/useChangePassword(). */
export function useSupportTicket() {
    const [submitting, setSubmitting] = useState(false)
    const [error, setError] = useState<string | null>(null)

    const submit = useCallback(async (title: string, description: string): Promise<boolean> => {
        setSubmitting(true)
        setError(null)
        try {
            await submitSupportTicket(title, description)
            return true
        } catch (cause) {
            setError(describeApiError(cause, {}, 'Could not submit your request. Please try again.'))
            return false
        } finally {
            setSubmitting(false)
        }
    }, [])

    return { submit, submitting, error }
}
