/**
 * What a farmer can tick about the leaf they photographed: the visible traits
 * that tell Arabica and Robusta apart, plus whether the leaf looks unhealthy.
 * The values match LEAF_ATTRIBUTES in backend/app/models/coffee_tree.py.
 */
export const LEAF_ATTRIBUTES = [
    { value: 'glossy_surface', label: 'Glossy surface' },
    { value: 'wavy_edges', label: 'Wavy edges' },
    { value: 'pointed_tip', label: 'Pointed tip' },
    { value: 'prominent_veins', label: 'Prominent veins' },
    { value: 'dark_green', label: 'Dark green' },
    { value: 'large_leaf', label: 'Large leaf' },
    { value: 'spots_or_discoloration', label: 'Spots or discoloration' },
] as const

export type LeafAttribute = typeof LEAF_ATTRIBUTES[number]['value']
