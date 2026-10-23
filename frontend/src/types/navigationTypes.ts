import { NavigatorScreenParams } from '@react-navigation/native';
import { CoffeeTree } from './GISTypes';

export type AuthStackParams = {
    AuthLanding: undefined,
    Login: undefined,
    Signup: undefined,
    Home: undefined
}

/**
 * The bottom tabs of the signed-in app.
 *
 * Declared so the navigator can be typed: without it every tab name is an
 * unchecked string and a typo between here and the tab bar's icon map only
 * shows up as a fallback glyph.
 */
export type HomeTabParams = {
    Home: undefined,
    Farms: undefined,
    Scanner: undefined,
    Harvest: undefined,
    Profile: undefined
}

export type RootStackParams = {
    Auth: undefined,
    // The farm list for someone browsing without an account
    GuestFarms: undefined,
    GuestFarmDetails: { farmId: string },
    Home: NavigatorScreenParams<HomeTabParams> | undefined,
    ActivityLogs: undefined,
    Notifications: undefined,
    Settings: undefined,
    EditInformation: undefined,
    ChangePassword: undefined,
    HelpSupport: undefined,
    ServerConnection: undefined,
    FarmForm: { farmId: string, pickedCoordinates?: [number, number] },
    HarvestRecords: undefined,
    HarvestForm: { harvestId: string },
    ViewMap: { farmId: string },
    TreeDetails: { tree: CoffeeTree },
    TreeForm: { tree: CoffeeTree },
    ChooseLocation: { farmId: string, coordinates?: [number, number] },
    // Not scoped to a farm: the QR code only encodes the tree's id, and the
    // backend looks it up directly (owner or a roaster the farm is shared with).
    ScanQr: undefined,
    // Changes saved on the phone that haven't reached the server yet
    PendingChanges: undefined,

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
