import { CoffeeTree, Farm } from "./gisTypes"

export type AuthStackParams = {
    AuthLanding: undefined,
    Login: undefined,
    Signup: undefined,
    Home: undefined
}

export type RootStackParams = {
    Auth: undefined,
    Home: undefined,
    // Dashboard/Home screens
    Notifications: undefined,
    ActivityLogs: undefined,
    Settings: undefined,
    EditInformation: undefined
    // Farm screens
    AddFarm: undefined,
    EditFarm: undefined,
    ViewMap: { farm: Farm },
    TreeDetails: { tree: CoffeeTree },
}
