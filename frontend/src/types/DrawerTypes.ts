import { UserType } from './DashboardTypes';

/**
 * Navigation drawer contracts.
 *
 * The person shown at the top of the drawer comes from the backend. The menu
 * items do not - they are app structure, not data - but which set of items
 * appears depends on the signed-in user's role, matching the designs where the
 * farmer, roaster and system admin drawers list different destinations.
 */

export type DrawerUser = {
    name: string
    /** Display form of the role, e.g. "Farmer". */
    roleLabel: string
    role: UserType
    /** Where the user is, shown under their name. */
    location: string
    /** Optional profile photo. Falls back to their initials when absent. */
    avatarUrl?: string
}

export type DrawerItem = {
    id: string
    label: string
    /** Material Design Icons glyph name. */
    iconName: string
}

// --- Wire format -----------------------------------------------------------

export type CurrentUserDto = {
    first_name: string;
    last_name: string;
    type: UserType;
    avatar_url?: string;
    /** Present on /api/users/me; only the edit screen consumes these. */
    email?: string;
    phone_number?: string;
    address?: string;
    city_province?: string;
    show_contact?: boolean;
}
