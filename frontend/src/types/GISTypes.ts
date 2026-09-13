import { Image } from "react-native"

export type MapStyle = {
    name: string,
    URL: string,
    Icon?: Image
}

export type CoffeeTree = {
    coordinates: Array<number>,
    name: string,
    farm: string,
    datePlanted: string,
    dateDocumented: string,
    treeAge: string,
}