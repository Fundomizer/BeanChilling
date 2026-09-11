export type AuthStackParams = {
    AuthLanding: undefined,
    Login: undefined,
    Signup: undefined,
    Home: undefined
}

export type RootStackParams = {
    Auth: undefined,
    Home: undefined,
    Notifications: undefined,
    ActivityLogs: undefined,
    Settings: undefined,
    EditInformation: undefined,
    /** A blank id adds a farm; an id edits that one. */
    FarmForm: { farmId: string },
    Harvesting: undefined,
    /** A blank id adds a record; an id edits that one. */
    HarvestForm: { harvestId: string }
}

/**
 * The routes that take no params.
 *
 * The drawer and the profile menu look their destination up in a table, so the
 * table's values are narrowed to these - a route needing params cannot be
 * reached that way.
 */
export type ParamlessRoute = {
    [K in keyof RootStackParams]: RootStackParams[K] extends undefined ? K : never
}[keyof RootStackParams]
