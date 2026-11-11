import { Image, LayoutChangeEvent, NativeScrollEvent, NativeSyntheticEvent, Pressable, ScrollView, ScrollViewInstance, Text, View } from "react-native";
import { RouteProp, useNavigation, useRoute } from "@react-navigation/native";
import { StackNavigationProp } from "@react-navigation/stack";
import { useRef, useState } from "react";
import MaterialDesignIcons from '@react-native-vector-icons/material-design-icons';
import ScreenHeader from "../../components/common/ScreenHeader";
import Map from "../../components/farm/Map";
import SwipeHintArrow from "../../components/farm/SwipeHintArrow";
import TreePhotoViewer from "../../components/farm/TreePhotoViewer";
import FactRow from "../../components/roaster/FactRow";
import { LEAF_ATTRIBUTES } from "../../constants/leafAttributes";
import { useBottomSafeSpace } from "../../hooks/useBottomSafeSpace";
import { useMapStyle } from "../../hooks/useMapStyle";
import { photoSource } from "../../services/photos/photoStorage";
import { guestTreeDetailsStyles as styles } from "../../styles/guest/guestTreeDetailsStyles";
import { roasterStyles } from "../../styles/roaster/roasterStyles";
import { COLORS, TEXT_STYLES } from "../../styles/theme";
import { RootStackParams } from "../../types/navigationTypes";
import { formatCoordinates } from "../../utils/coordinatesFormatter";
import { formatDate } from "../../utils/dateFormatter";
import { treeLabel, treeNameLine, treeTraitFacts } from "../../utils/treeDisplayId";
import { codeTail } from "../../utils/codeTail";

type GuestTreeNav = StackNavigationProp<RootStackParams, 'GuestTreeDetails'>;

// Close enough to tell one tree from its neighbours
const TREE_ZOOM = 18

/**
 * One tree for a roaster (Figma "TreeDetails · Roaster"), opened from its pin
 * or its QR tag: the photos, where it stands, and its record. Read-only: no
 * QR card, no share, no edit.
 */
export default function GuestTreeDetailsScreen() {
    const navigation = useNavigation<GuestTreeNav>()
    const { tree } = useRoute<RouteProp<RootStackParams, 'GuestTreeDetails'>>().params
    const bottomSpace = useBottomSafeSpace()
    const { mapStyle } = useMapStyle()

    const [activePhoto, setActivePhoto] = useState<'tree' | 'leaf'>('tree')
    const [failedPhotos, setFailedPhotos] = useState<string[]>([])
    const [heroWidth, setHeroWidth] = useState(0)
    const [viewerOpen, setViewerOpen] = useState(false)
    const pagerRef = useRef<ScrollViewInstance>(null)

    const isArabica = tree.coffeeType === 'arabica'
    const photoPages = [
        { which: 'tree' as const, source: photoSource(tree.treePhotoUrl) },
        { which: 'leaf' as const, source: photoSource(tree.leafPhotoUrl) },
    ]
    const leafAttributes = LEAF_ATTRIBUTES
        .filter((item) => tree.leafAttributes?.includes(item.value))
        .map((item) => item.label)
        .join(', ')
    const farmLabel = tree.displayId ? `${tree.farm}${codeTail(tree.displayId.replace(/-[ART]\d+$/, ''))}` : tree.farm

    function showPhoto(which: 'tree' | 'leaf') {
        setActivePhoto(which)
        pagerRef.current?.scrollTo({ x: which === 'tree' ? 0 : heroWidth, animated: true })
    }

    function handleSwipeEnd(event: NativeSyntheticEvent<NativeScrollEvent>) {
        if (heroWidth <= 0) return
        setActivePhoto(Math.round(event.nativeEvent.contentOffset.x / heroWidth) === 0 ? 'tree' : 'leaf')
    }

    function handleViewerIndexChange(index: number) {
        setActivePhoto(index === 0 ? 'tree' : 'leaf')
        pagerRef.current?.scrollTo({ x: index * heroWidth, animated: false })
    }

    return (
        <View style={roasterStyles.screen}>
            <ScreenHeader
                title={tree.displayId ?? treeLabel(tree)}
                left="back"
                variant="appBar"
                onLeftPress={() => navigation.goBack()}
            />

            <ScrollView contentContainerStyle={[styles.body, { paddingBottom: 16 + bottomSpace }]}>
                {treeNameLine(tree) && <Text style={roasterStyles.titleSmall} accessibilityRole="header">{treeNameLine(tree)}</Text>}
                <View style={styles.hero} onLayout={(event: LayoutChangeEvent) => setHeroWidth(event.nativeEvent.layout.width)}>
                    {heroWidth > 0 && (
                        <ScrollView
                            ref={pagerRef}
                            horizontal
                            pagingEnabled
                            nestedScrollEnabled
                            showsHorizontalScrollIndicator={false}
                            onMomentumScrollEnd={handleSwipeEnd}
                            accessibilityLabel="Tree and leaf photos, swipe to change"
                        >
                            {photoPages.map(({ which, source }) => (
                                <View key={which} style={[styles.heroPage, { width: heroWidth }]}>
                                    {source && !failedPhotos.includes(source.uri) ? (
                                        <Pressable
                                            onPress={() => setViewerOpen(true)}
                                            style={styles.heroImage}
                                            accessibilityRole="imagebutton"
                                            accessibilityLabel={`View the ${which} photo full size`}
                                        >
                                            <Image
                                                source={source}
                                                style={styles.heroImage}
                                                onError={() => setFailedPhotos((failed) => [...failed, source.uri])}
                                            />
                                        </Pressable>
                                    ) : (
                                        <View style={styles.heroPlaceholder}>
                                            <MaterialDesignIcons name="pine-tree" size={40} color={COLORS.rdTextSecondary} />
                                        </View>
                                    )}
                                </View>
                            ))}
                        </ScrollView>
                    )}

                    <View style={[styles.varietyBadge, { backgroundColor: isArabica ? COLORS.rdArabicaContainer : COLORS.rdRobustaContainer }]}>
                        <View style={[styles.varietyLetter, { backgroundColor: isArabica ? COLORS.rdArabica : COLORS.rdRobusta }]}>
                            <Text style={styles.varietyLetterLabel}>{isArabica ? 'A' : 'R'}</Text>
                        </View>
                        <Text style={styles.varietyLabel}>{isArabica ? 'Arabica' : 'Robusta'}</Text>
                    </View>

                    <View style={styles.chips}>
                        {(['tree', 'leaf'] as const).map((which) => {
                            const selected = activePhoto === which
                            return (
                                <Pressable
                                    key={which}
                                    onPress={() => showPhoto(which)}
                                    style={[styles.chip, selected ? styles.chipSelected : styles.chipUnselected]}
                                    accessibilityRole="button"
                                    accessibilityState={{ selected }}
                                >
                                    {selected && <MaterialDesignIcons name="check" size={18} color={COLORS.rdOnPrimaryContainer} />}
                                    <Text style={styles.chipLabel}>{which === 'tree' ? 'Tree photo' : 'Leaf photo'}</Text>
                                </Pressable>
                            )
                        })}
                    </View>

                    {/* The photos swipe, which nothing else hints at (as on the owner's tree page) */}
                    {heroWidth > 0 && (activePhoto === 'tree'
                        ? <SwipeHintArrow side="right" target="leaf" onPress={() => showPhoto('leaf')} />
                        : <SwipeHintArrow side="left" target="tree" onPress={() => showPhoto('tree')} />)}
                </View>

                <TreePhotoViewer
                    visible={viewerOpen}
                    photos={photoPages}
                    initialIndex={activePhoto === 'tree' ? 0 : 1}
                    onClose={() => setViewerOpen(false)}
                    onIndexChange={handleViewerIndexChange}
                />

                <View style={roasterStyles.card}>
                    <View style={styles.miniMap} pointerEvents="none">
                        <Map
                            mapStyle={mapStyle}
                            centre={tree.coordinates}
                            zoom={TREE_ZOOM}
                            interactive={false}
                            coffeeMarkers={[tree]}
                            markerVariant="roaster"
                        />
                    </View>
                    <View style={styles.caption}>
                        <Text style={roasterStyles.titleSmall}>Where this tree is</Text>
                        <Text style={roasterStyles.bodySecondary}>
                            Check that the tag is on the tree at this spot. If the pin is far from you, the tag may have been moved.
                        </Text>
                    </View>
                </View>

                <View style={roasterStyles.card}>
                    <FactRow
                        label="GPS coordinates"
                        value={formatCoordinates(tree.coordinates)}
                        rule={false}
                        valueStyle={[TEXT_STYLES.tag, { color: COLORS.rdPrimary }]}
                    />
                    {tree.address ? <FactRow label="Address" value={tree.address} /> : null}
                    <FactRow label="Farm" value={farmLabel} />
                    <FactRow label="Date planted" value={tree.datePlanted ? formatDate(tree.datePlanted) : 'Not known'} />
                    <FactRow label="Date documented" value={formatDate(tree.dateDocumented)} />
                    <FactRow label="Leaf photo attributes" value={leafAttributes || 'None recorded'} />
                    {treeTraitFacts(tree).map((fact) => (
                        <FactRow key={fact.label} label={fact.label} value={fact.value} />
                    ))}
                </View>
            </ScrollView>
        </View>
    )
}
