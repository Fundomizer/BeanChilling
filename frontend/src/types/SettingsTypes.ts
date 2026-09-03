/**
 * Settings contracts.
 *
 * The designs (Figma 505:455 farmer, 644:5768 roaster) show one master
 * notification switch and a list of the topics it covers. The topics differ by
 * role, so the backend supplies them rather than the app hard-coding a set.
 */

export type NotificationSettings = {
    enabled: boolean;
    /** Labels shown beneath the switch, e.g. "Harvest updates". */
    topics: string[];
};

// --- Wire format -----------------------------------------------------------

export type NotificationSettingsDto = {
    enabled: boolean;
    topics: string[];
};
