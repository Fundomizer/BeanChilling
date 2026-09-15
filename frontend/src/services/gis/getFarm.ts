import { Farm } from "../../types/gisTypes";


/**
 * Fetches the farms a user has
 * - @param user the user credentials. Left as nullable for now
 * @returns 
 */
export function getFarms(user?: string): Farm[] {
    // TODO this should call the API endpoint of the Flask server

    return [
        {
            id: 1,
            name: "Bukidnon Highland Farm",
            address: "Bukidnon, Mindanao",
            areaHectares: 42000, // ~4.2 ha
            treeCount: 847,
            arabicaCount: 610,
            robustaCount: 237,
            trees: [
                {
                    coordinates: [120.599, 16.402],
                    id: 1,
                    farmId: 1,
                    name: "Robusta1",
                    coffeeType: "robusta",
                    farm: "Bukidnon Highland Farm",
                    datePlanted: new Date("May 8, 2020"),
                    dateDocumented: new Date("May 8, 2020"),
                    treeAge: "2 years",
                    healthStatus: "unknown",
                    qrCode: "demo-qr1",
                    notes: "Need to get this checked out"
                },
                {
                    coordinates: [120.60096991856136, 16.399443335821246],
                    id: 2,
                    farmId: 1,
                    name: "Arabica1",
                    farm: "Bukidnon Highland Farm",
                    coffeeType: "arabica",
                    datePlanted: new Date("May 9, 2020"),
                    dateDocumented: new Date("May 9, 2020"),
                    treeAge: "2 years",
                    healthStatus: "healthy",
                    qrCode: "demo-qr2"
                },
                {
                    coordinates: [120.60250124, 16.40130552],
                    id: 3,
                    farmId: 1,
                    name: "Arabica2",
                    farm: "Bukidnon Highland Farm",
                    coffeeType: "arabica",
                    datePlanted: new Date("June 2, 2021"),
                    dateDocumented: new Date("June 2, 2021"),
                    treeAge: "1 year",
                    healthStatus: "healthy",
                    qrCode: "demo-qr3",
                    notes: "Leaves showing slight discoloration"
                },],
        },
        {
            id: 2,
            name: "Lantapan Plot B",
            address: "Lantapan, Bukidnon",
            areaHectares: 18500, // ~1.85 ha
            treeCount: 312,
            arabicaCount: 90,
            robustaCount: 222,
            trees: [{
                coordinates: [125.06231, 8.12345],
                id: 4,
                farmId: 2,
                name: "Robusta2",
                farm: "Lantapan Plot B",
                coffeeType: "robusta",
                datePlanted: new Date("March 15, 2022"),
                dateDocumented: new Date("March 15, 2022"),
                treeAge: "8 months",
                healthStatus: "healthy",
                qrCode: "demo-qr4"
            },
            {
                coordinates: [125.06305, 8.12410],
                id: 5,
                farmId: 2,
                name: "Robusta3",
                farm: "Lantapan Plot B",
                coffeeType: "robusta",
                datePlanted: new Date("March 18, 2022"),
                dateDocumented: new Date("March 18, 2022"),
                treeAge: "8 months",
                healthStatus: "diseased",
                qrCode: "demo-qr5",
                notes: "Possible leaf rust — flagged for inspection"
            },],
        },
        {
            id: 3,
            name: "Sitio Kibangay Farm",
            address: "Malaybalay, Bukidnon",
            areaHectares: 65000, // ~6.5 ha
            treeCount: 1204,
            arabicaCount: 980,
            robustaCount: 224,
            trees: [{
                coordinates: [125.12788, 8.15731],
                id: 6,
                farmId: 3,
                name: "Arabica3",
                farm: "Sitio Kibangay Farm",
                coffeeType: "arabica",
                datePlanted: new Date("January 10, 2019"),
                dateDocumented: new Date("January 10, 2019"),
                treeAge: "5 years",
                healthStatus: "healthy",
                qrCode: "demo-qr6"
            },
            {
                coordinates: [125.12850, 8.15680],
                id: 7,
                farmId: 3,
                name: "Arabica4",
                farm: "Sitio Kibangay Farm",
                coffeeType: "arabica",
                datePlanted: new Date("January 12, 2019"),
                dateDocumented: new Date("January 12, 2019"),
                treeAge: "5 years",
                healthStatus: "unknown",
                qrCode: "demo-qr7"
            },
            {
                coordinates: [125.12905, 8.15602],
                id: 8,
                farmId: 3,
                name: "Robusta4",
                farm: "Sitio Kibangay Farm",
                coffeeType: "robusta",
                datePlanted: new Date("February 20, 2020"),
                dateDocumented: new Date("February 20, 2020"),
                treeAge: "3 years",
                healthStatus: "healthy",
                qrCode: "demo-qr8"
            },]
        },
    ]
}