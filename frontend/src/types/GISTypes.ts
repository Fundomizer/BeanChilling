import { Image } from "react-native"

export type MapStyle = {
    name: string,
    URL: string,
    Icon?: Image
}

export type Annotation = {
    coordinates: Array<number>,
    thumbnail?: Image,
    title: string,
    description?: string,
    coffeeType?: string,
    datePlanted?: string
}