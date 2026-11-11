import { Pressable, ScrollView, View } from 'react-native';
import { RouteProp, useNavigation, useRoute } from '@react-navigation/native';
import { useEffect, useState } from 'react';
import { Snackbar } from 'react-native-paper';
import { StackNavigationProp } from '@react-navigation/stack';
import MaterialDesignIcons from '@react-native-vector-icons/material-design-icons';
import AsyncState from '../../components/common/AsyncState';
import ScreenHeader from '../../components/common/ScreenHeader';
import HarvestRecordRow from '../../components/harvest/HarvestRecordRow';
import { useFarms } from '../../hooks/useFarms';
import { useHarvests } from '../../hooks/useHarvests';
import { useBottomSafeSpace } from '../../hooks/useBottomSafeSpace';
import { useRefreshOnFocus } from '../../hooks/useRefreshOnFocus';
import { isFarmOwner } from '../../services/auth/session';
import { RootStackParams } from '../../types/navigationTypes';
import { roasterStyles } from '../../styles/roaster/roasterStyles';
import { harvestStyles as styles } from '../../styles/harvest/farmOverviewStyle';
import EmptyState from '../../components/common/EmptyState';
import { COLORS } from '../../styles/theme';

type HarvestingNav = StackNavigationProp<RootStackParams>;

/** Every harvest record, newest first (Figma "HarvestRecords"). Tap one to edit it. */
export default function HarvestingScreen() {
    const navigation = useNavigation<HarvestingNav>()
    const { data, loading, error, reload } = useHarvests()
    const { data: farms } = useFarms()
    const bottomSpace = useBottomSafeSpace()
    // Only owners sign in; the check keeps any other account read-only
    const canEdit = isFarmOwner()
    const justSaved = useRoute<RouteProp<RootStackParams, 'HarvestRecords'>>().params?.justSaved
    const [notice, setNotice] = useState<{ kg: string, offline: boolean } | null>(null)
    useEffect(() => {
        if (justSaved) setNotice(justSaved)
    }, [justSaved])

    // The form opens on top of this list, so coming back doesn't remount it
    useRefreshOnFocus(reload)

    const codeOf = (farmId: string) => farms?.find((farm) => farm.id === farmId)?.code
    const records = [...(data ?? [])].sort((a, b) => b.harvestDate.localeCompare(a.harvestDate))

    return (
        <View style={roasterStyles.screen}>
            <ScreenHeader
                title="Harvest records"
                left="back"
                variant="appBar"
                onLeftPress={() => navigation.goBack()}
                right={canEdit ? (
                    <Pressable
                        onPress={() => navigation.navigate('HarvestForm', { harvestId: '' })}
                        style={styles.barIcon}
                        accessibilityRole="button"
                        accessibilityLabel="Log harvest"
                    >
                        <MaterialDesignIcons name="plus" size={24} color={COLORS.rdPrimary} />
                    </Pressable>
                ) : undefined}
            />
            <AsyncState loading={loading} error={error} onRetry={reload} hasData={Boolean(data)}>
                <ScrollView contentContainerStyle={[styles.list, { paddingBottom: 16 + bottomSpace }]}>
                    {records.length === 0 && (
                        <View style={roasterStyles.card}>
                            <EmptyState
                                title="No harvests recorded yet"
                                detail={canEdit
                                    ? 'Log each pick with its date and kg of fresh cherry. Two finished seasons give each farm an estimate.'
                                    : 'Harvests logged on your farms show here.'}
                                actions={canEdit ? [{ label: 'Log a harvest', onPress: () => navigation.navigate('HarvestForm', { harvestId: '' }) }] : undefined}
                            />
                        </View>
                    )}
                    {records.map((record) => (
                        <HarvestRecordRow
                            key={record.id}
                            card
                            record={record}
                            farmCode={codeOf(record.farmId)}
                            onPress={canEdit ? () => navigation.navigate('HarvestForm', { harvestId: record.id }) : undefined}
                        />
                    ))}
                </ScrollView>
            </AsyncState>

            <Snackbar
                visible={notice !== null}
                onDismiss={() => setNotice(null)}
                duration={Snackbar.DURATION_MEDIUM}
                style={styles.snackbar}
                action={notice?.offline ? { label: 'View', onPress: () => navigation.navigate('PendingChanges') } : undefined}
            >
                {notice
                    ? `Harvest saved · ${notice.kg} kg.${notice.offline ? ' Uploads when online.' : ''}`
                    : ''}
            </Snackbar>
        </View>
    )
}
