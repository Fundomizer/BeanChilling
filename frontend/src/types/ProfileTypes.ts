/**
 * Editable profile fields.
 *
 * Read from the same /api/users/me the drawer uses - the DTO is a superset and
 * each consumer maps the parts it needs, so there is one endpoint for one user.
 */

export type UserProfile = {
    fullName: string;
    email: string;
    phoneNumber: string;
    address: string;
    cityProvince: string;
    /** Whether roasters see the email and phone number on this owner's farm pages. */
    showContact: boolean;
};

export type UserProfileUpdateDto = {
    first_name: string;
    last_name: string;
    email: string;
    phone_number: string;
    address: string;
    city_province: string;
    show_contact: boolean;
};
