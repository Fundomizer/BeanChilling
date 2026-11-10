import { isApiError } from "@/services/client_services";

export function describeUserError(err: unknown, action = "save the changes"): string {
    if (!isApiError(err)) return "Can't reach the server. Please try again.";

    switch (err.code) {
        case "email_already_registered":
            return "An account with this email already exists.";
        case "user_not_found":
            return "This user no longer exists. Refresh the list and try again.";
        case "validation_error": {
            const [field, messages] = Object.entries(err.details?.details ?? {})[0] ?? [];
            return field ? `${field}: ${messages[0]}` : "Please check the form fields.";
        }
        default:
            return `Could not ${action} (${err.code}).`;
    }
}