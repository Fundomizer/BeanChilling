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
    /** The tab navigator. Params let a screen jump straight to one tab. */
    Home: NavigatorScreenParams<HomeTabParams> | undefined,
    ActivityLogs: undefined,
    Settings: undefined,
    EditInformation: undefined,
    /** A blank id adds a farm; an id edits that one. */
    FarmForm: { farmId: string },
    /** The full harvest record list, reached from the Harvest tab. */
    HarvestRecords: undefined,
    /** A blank id adds a record; an id edits that one. */
    HarvestForm: { harvestId: string },
    /**
     * The farm map, opened from a farm card. Only the id crosses the boundary;
     * the map resolves its own farm and trees.
     */
    ViewMap: { farmId: string },
    /**
     * One tree's detail sheet, opened from a map marker. The tree travels whole
     * because a just-geotagged tree lives only in the map's local state and has
     * no id to look up yet.
     */
    TreeDetails: { tree: CoffeeTree }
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
    EditInformation: undefined
    // Farm screens
    AddFarm: undefined,
    EditFarm: undefined,
    ViewMap: { farm: Farm },
    TreeDetails: { tree: CoffeeTree },
}
