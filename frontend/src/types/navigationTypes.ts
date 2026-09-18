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
    Home: NavigatorScreenParams<HomeTabParams> | undefined,
    ActivityLogs: undefined,
    Settings: undefined,
    EditInformation: undefined,
    FarmForm: { farmId: string },
    HarvestRecords: undefined,
    HarvestForm: { harvestId: string },
    ViewMap: { farmId: string },
    TreeDetails: { tree: CoffeeTree },
    ChooseLocation: undefined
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
    // TODO fix this red lines
    // idk what these are for
    EditInformation: undefined
    // Farm screens
    AddFarm: undefined
    EditFarm: undefined
    ViewMap: { farm: Farm }
    TreeDetails: { tree: CoffeeTree }
}
