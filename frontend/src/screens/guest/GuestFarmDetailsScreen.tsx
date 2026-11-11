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
import { Alert, Clipboard, Linking, Pressable, ScrollView, Text, ToastAndroid, View } from 'react-native';
import ActionButton from '../../components/common/ActionButton';
import ScreenHeader from '../../components/common/ScreenHeader';
import { RootStackParams } from '../../types/navigationTypes';
import EmptyState from '@/components/common/EmptyState';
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
 * How a roaster reaches the owner: the email and phone number the owner shares
 * on the farm page. Roasters have no account, so there is no in-app message;
 * an owner who hides their details shows their name only.
 */
function contactOwner(email: string | null | undefined, phone: string | null | undefined) {
    // A phone with no dialer or mail app can't open the link; copying still works
    const open = (url: string, what: string) => Linking.openURL(url)
        .catch(() => ToastAndroid.show(`No app here can open this. Copy the ${what} instead.`, ToastAndroid.LONG))
    const call = { text: 'Call', onPress: () => { open(`tel:${phone}`, 'phone number') } }
    const write = { text: 'Email', onPress: () => { open(`mailto:${email}`, 'email address') } }
    if (email && phone) {
        Alert.alert('Contact the owner', `${phone}\n${email}`, [{ text: 'Cancel', style: 'cancel' }, write, call])
    } else if (phone) {
        call.onPress()
    } else if (email) {
        write.onPress()
    }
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
    const { data: summary } = useResource(fetchSummary, "Couldn't load harvests")
    const bottomSpace = useBottomSafeSpace();
    const canContact = Boolean(farm?.showContact && (farm.email || farm.contactNo));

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
                                <SectionCard label="Latest recorded harvest">
                                    {summary.latest_harvest ? (
                                        <View style={styles.latestRow}>
                                            <Text style={roasterStyles.titleSmall}>
                                                {formatLongDate(summary.latest_harvest.harvest_date)}
                                            </Text>
                                            <Text style={styles.latestKg}>{`${summary.latest_harvest.quantity_kg} kg`}</Text>
                                        </View>
                                    ) : (
                                        <EmptyState
                                            title="No harvests recorded yet"
                                            detail={canContact
                                                ? "The owner hasn't logged a harvest in the app yet. To ask about volumes, contact them from this page."
                                                : "The owner hasn't logged a harvest in the app yet."}
                                        />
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
                                    <FactRow label="Email and phone" value="Not shared by the owner" />
                                )}
                            </SectionCard>

                        </ScrollView>

                        {/* Both things a roaster does from here stay in reach: see the
                            trees, or call or email the owner by the details they share */}
                        <View style={[roasterStyles.footer, styles.footerRow]}>
                            {canContact && (
                                <View style={styles.footerAction}>
                                    <ActionButton
                                        label="Contact"
                                        icon={farm.contactNo ? 'phone-outline' : 'email-outline'}
                                        tone="brandOutline"
                                        shape="pill"
                                        height={56}
                                        onPress={() => contactOwner(farm.email, farm.contactNo)}
                                    />
                                </View>
                            )}
                            <View style={[styles.footerAction, styles.footerPrimary]}>
                                <ActionButton
                                    label="Trees on map"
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
