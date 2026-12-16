import { NavigatorScreenParams } from '@react-navigation/native';
import { CoffeeTree } from './GISTypes';
import { LeafAttribute } from '../constants/leafAttributes';

/**
 * A tree started from a leaf scan: the map opens the Add coffee tree sheet
 * with these already filled in (Figma "Scanner · Result" -> "Add as new tree").
 */
export type NewTreeDraft = {
    leafPhotoUri: string,
    /** Where the leaf photo was taken; absent for a gallery photo. */
    coordinates?: [number, number],
    /** Left out when the model wasn't sure and the owner didn't pick one. */
    variety?: CoffeeTree['coffeeType'],
    confidence?: number,
    leafAttributes: LeafAttribute[],
}

export type AuthStackParams = {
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
    // The roaster redesign's own screens: every farm on one map, one farm's
    // trees, a tree read-only, and the QR scanner
    GuestFarmsMap: undefined,
    GuestMap: { farmId: string },
    GuestTreeDetails: { tree: CoffeeTree },
    GuestScanQr: undefined,
    FarmDetails: { farmId: string },
    // With a farm, the explanation ends with that farm's own numbers
    HowEstimated: { farmId?: string } | undefined,
    Home: NavigatorScreenParams<HomeTabParams> | undefined,
    ActivityLogs: undefined,
    Settings: undefined,
    EditInformation: undefined,
    ChangePassword: undefined,
    DeleteAccount: undefined,
    ServerConnection: undefined,
    FarmForm: { farmId: string, pickedCoordinates?: [number, number] },
    // justSaved: the snackbar after logging a harvest from this list
    HarvestRecords: { justSaved?: { kg: string, offline: boolean } } | undefined,
    // farmId fills in the farm when logging from that farm's page;
    // pastSeason opens the calendar at once, for a harvest from an earlier year
    HarvestForm: { harvestId: string, farmId?: string, pastSeason?: boolean },
    ViewMap: { farmId: string, newTree?: NewTreeDraft, savedTree?: CoffeeTree, savedNotice?: string },
    // Redesign (Nov 11): Add tree in 3 steps (photos, location, details); resume continues the saved draft
    // setup: adding trees during farm setup, before the farm is saved (the trees go back to setup)
    AddTree: { farmId?: string, resume?: boolean, leaf?: NewTreeDraft, setup?: { name: string, coordinates?: [number, number] } },
    // Redesign (Nov 11): first farm setup in 4 steps (details, trees, past harvests, check)
    FarmSetup: { farmId?: string },
    TreeDetails: { tree: CoffeeTree },
    // Owner only: trees whose variety is still the AI's guess (Figma 667:1751)
    TreesToConfirm: undefined,
    // pickedCoordinates comes back from Pick location ("Move pin")
    TreeForm: { tree: CoffeeTree, pickedCoordinates?: [number, number] },
    // returnTo: which form gets the picked point -- the farm's, or Edit tree's
    ChooseLocation: { farmId: string, coordinates?: [number, number], returnTo?: 'FarmForm' | 'TreeForm' | 'FarmSetup' },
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
