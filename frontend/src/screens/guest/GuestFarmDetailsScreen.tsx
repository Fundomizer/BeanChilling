import AsyncState from '@/components/common/AsyncState';
import HarvestEstimateCard from '@/components/farm/HarvestEstimateCard';
import FactRow from '@/components/roaster/FactRow';
import SectionCard from '@/components/roaster/SectionCard';
import { useBottomSafeSpace } from '@/hooks/useBottomSafeSpace';
import { useGuestFarm } from '@/hooks/useFarm';
import { useResource } from '@/hooks/useResource';
import { getHarvestSummary } from '@/services/harvest/getHarvestSummary';
import { guestFarmDetailsStyle as styles } from '@/styles/guest/guestStyles';
import { roasterStyles } from '@/styles/roaster/roasterStyles';
import { COLORS } from '@/styles/theme';
import { formatCoordinates } from '@/utils/coordinatesFormatter';
import { farmComposition } from '@/utils/farmComposition';
import { formatLongDate } from '@/utils/formatHarvestDate';
import { farmProfileFacts } from '@/utils/farmProfile';
import MaterialDesignIcons from '@react-native-vector-icons/material-design-icons';
import { RouteProp, useNavigation, useRoute } from '@react-navigation/native';
import { StackNavigationProp } from '@react-navigation/stack';
import { useCallback } from 'react';
// Clipboard is deprecated in core but still ships; no clipboard package is installed
import { Clipboard, Linking, Pressable, ScrollView, Text, ToastAndroid, View } from 'react-native';
import ActionButton from '../../components/common/ActionButton';
import ScreenHeader from '../../components/common/ScreenHeader';
import { RootStackParams } from '../../types/navigationTypes';
import { codeTail } from '../../utils/codeTail';

type FarmDetailsRoute = RouteProp<RootStackParams, 'GuestFarmDetails'>;
type FarmDetailsNav = StackNavigationProp<RootStackParams, 'GuestFarmDetails'>;

/** Copies a contact detail and says so, since nothing else on screen changes. */
function copy(value: string, what: string) {
    Clipboard.setString(value)
    ToastAndroid.show(`${what} copied`, ToastAndroid.SHORT)
}

function CopyButton({ value, what }: { value: string; what: string }) {
    return (
        <Pressable
            onPress={() => copy(value, what)}
            style={roasterStyles.factTrailing}
            accessibilityRole="button"
            accessibilityLabel={`Copy ${what.toLowerCase()}`}
        >
            <MaterialDesignIcons name="content-copy" size={20} color={COLORS.rdTextSecondary} />
        </Pressable>
    )
}

/**
 * Read-only farm page for a roaster (Figma "FarmDetails · Roaster"): the
 * harvest estimate first, then the latest actual harvest, what grows on the
 * farm, and how to reach its owner.
 */
export default function GuestFarmDetailsScreen() {
    const navigation = useNavigation<FarmDetailsNav>();
    const { farmId } = useRoute<FarmDetailsRoute>().params;

    const { data: farm, loading, error, reload } = useGuestFarm(farmId)
    const fetchSummary = useCallback((signal?: AbortSignal) => getHarvestSummary(farmId, signal), [farmId])
    const { data: summary } = useResource(fetchSummary, 'Could not load harvests')
    const bottomSpace = useBottomSafeSpace();

    return (
        <View style={[roasterStyles.screen, { paddingBottom: bottomSpace }]}>
            <ScreenHeader title="Farm details" left="back" variant="appBar" onLeftPress={() => navigation.goBack()} />
            <AsyncState loading={loading} error={error} onRetry={reload} hasData={Boolean(farm)}>
                {farm && (
                    <>
                        <ScrollView contentContainerStyle={roasterStyles.body}>
                            <View style={styles.roasterTitleBlock}>
                                <Text style={styles.roasterFarmName}>
                                    {farm.name}
                                    {farm.code ? <Text style={roasterStyles.codeSuffix}>{codeTail(farm.code)}</Text> : null}
                                </Text>
                                <Text style={roasterStyles.bodySecondary}>{farm.address || 'No address set'}</Text>
                                <View style={styles.ownerRow}>
                                    {farm.code ? (
                                        <View style={styles.codeChip}>
                                            <Text style={styles.codeChipLabel}>{farm.code}</Text>
                                        </View>
                                    ) : null}
                                    <Text style={[roasterStyles.bodySecondary, styles.ownerText]} numberOfLines={1}>
                                        {`Owner: ${farm.ownerName}`}
                                    </Text>
                                </View>
                            </View>

                            {summary && (
                                <SectionCard label="Harvest estimate">
                                    <HarvestEstimateCard
                                        summary={summary}
                                        onHowEstimated={() => navigation.navigate('HowEstimated', { farmId })}
                                    />
                                </SectionCard>
                            )}

                            {summary && (
                                <SectionCard label="Latest recorded harvest · actual">
                                    {summary.latest_harvest ? (
                                        <View style={styles.latestRow}>
                                            <Text style={roasterStyles.titleSmall}>
                                                {formatLongDate(summary.latest_harvest.harvest_date)}
                                            </Text>
                                            <Text style={styles.latestKg}>{`${summary.latest_harvest.quantity_kg} kg`}</Text>
                                        </View>
                                    ) : (
                                        <View style={styles.latestRow}>
                                            <Text style={roasterStyles.bodySecondary}>No harvests recorded yet</Text>
                                        </View>
                                    )}
                                </SectionCard>
                            )}

                            <SectionCard label="Coffee on this farm" padded>
                                <Text style={roasterStyles.titleSmall}>
                                    {farmComposition(farm.treeCount, farm.arabicaCount, farm.robustaCount)}
                                </Text>
                            </SectionCard>

                            <SectionCard label="Farm information">
                                <FactRow label="Address" value={farm.address || 'No address set'} rule={false} />
                                {farm.coordinates && (
                                    <FactRow label="GPS coordinates" value={formatCoordinates(farm.coordinates)} />
                                )}
                                {farmProfileFacts(farm).map((fact) => (
                                    <FactRow key={fact.label} label={fact.label} value={fact.value} />
                                ))}
                            </SectionCard>

                            <SectionCard label="Owner & contact">
                                <FactRow label="Farm owner" value={farm.ownerName} rule={false} />
                                {farm.showContact ? (
                                    <>
                                        {farm.email ? (
                                            <FactRow
                                                label="Email"
                                                value={farm.email}
                                                onValuePress={() => Linking.openURL(`mailto:${farm.email}`)}
                                                trailing={<CopyButton value={farm.email} what="Email" />}
                                            />
                                        ) : null}
                                        {farm.contactNo ? (
                                            <FactRow
                                                label="Phone number"
                                                value={farm.contactNo}
                                                onValuePress={() => Linking.openURL(`tel:${farm.contactNo}`)}
                                                trailing={<CopyButton value={farm.contactNo} what="Phone number" />}
                                            />
                                        ) : null}
                                    </>
                                ) : (
                                    <FactRow label="Email and phone" value="Not shared. Send a message instead." />
                                )}
                            </SectionCard>

                        </ScrollView>

                        {/* Both things a roaster does from here stay in reach: see the
                            trees, or write to the owner (whether or not they share
                            their email and phone) */}
                        <View style={[roasterStyles.footer, styles.footerRow]}>
                            <View style={styles.footerAction}>
                                <ActionButton
                                    label="Contact"
                                    icon="email-outline"
                                    tone="brandOutline"
                                    shape="pill"
                                    height={56}
                                    onPress={() => navigation.navigate('FarmInquiry', { farmId, farmName: farm.name })}
                                />
                            </View>
                            <View style={[styles.footerAction, styles.footerPrimary]}>
                                <ActionButton
                                    label="View trees on map"
                                    icon="map-outline"
                                    tone="brand"
                                    shape="pill"
                                    height={56}
                                    onPress={() => navigation.navigate('GuestMap', { farmId })}
                                />
                            </View>
                        </View>
                    </>
                )}
            </AsyncState>
        </View>
    );
}
